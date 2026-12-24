import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

import Loading from "#/components/loading";
import { Button } from "#/components/ui/button";
import { RichEditor } from "#/components/ui/custom/rich";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { Input } from "#/components/ui/input";
import { PageContent, PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import FormWrapper from "#/components/ui/wrappers/form";
import useBackend from "#/hooks/use-backend";
import useSearchParams from "#/hooks/use-search-params";
import { getSession } from "#/lib/auth/auth.functions";
import type { CommunityPost } from "#/lib/client/community";
import { Organization } from "#/lib/client/schema";
import { notifyLoading } from "#/lib/utils";

const schema = z.object({
  title: z.string().min(1, "Enter a title."),
  description: z.string().min(1, "Describe your solution."),
  duration: z.number().min(1, "Enter at least 1 day."),
  costs: z.number().min(0, "Enter 0 or more."),
  organizationId: z.string().min(1, "Choose an organization."),
});

export const Route = createFileRoute("/(platform)/community/$id/offer/")({
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    if (!session) throw redirect({ href: `/auth?redirect=${encodeURIComponent(location.href)}` });
  },
  component: Page,
});

function Page() {
  const backend = useBackend();
  const navigate = useNavigate();
  const params = Route.useParams();
  const searchParams = useSearchParams();
  const form = useForm({ resolver: zodResolver(schema) });
  const { reset, setValue } = form;

  const postId = params.id as string;
  const proposalId = searchParams.get("edit");
  const mode = proposalId ? "update" : "create";

  const [loading, setLoading] = useState<boolean>(false);
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const handleSubmit = form.handleSubmit(async (data) => {
    const proposalData = {
      title: data.title,
      content: data.description,
      duration: data.duration,
      cost: data.costs,
      organizationId: data.organizationId,
    };

    try {
      await notifyLoading(
        mode === "update" ? "Saving proposal…" : "Submitting proposal…",
        mode === "update"
          ? backend.community.updateProposal(proposalId!, proposalData)
          : backend.community.createProposal(postId, proposalData),
      );
      toast.success(mode === "update" ? "Proposal saved." : "Proposal submitted.");
      navigate({ to: "/community/$id", params: { id: postId } });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not save your proposal.");
    }
  });

  useEffect(() => {
    setLoading(true);
    reset({
      title: "",
      description: "",
      duration: 1,
      costs: 0,
      organizationId: "",
    });
    Promise.all([
      backend.community.getPost(postId).then((post) => {
        if (post.type !== "problem") {
          toast.error("This is not a problem statement");
          navigate({ to: "/community/$id", params: { id: postId } });
          return;
        }
        setPost(post);
      }),
      backend.user.getUserOrganizations().then((orgs) => {
        setOrganizations(orgs);
        // Most people belong to one organization, so choose it for them.
        if (!proposalId && orgs.length === 1) setValue("organizationId", orgs[0].id);
      }),
      proposalId
        ? backend.community.getProposals(postId).then((proposals) => {
            const proposal = proposals.find((proposal) => proposal.id === proposalId);
            if (proposal) {
              reset({
                title: proposal.title,
                description: proposal.content,
                duration: proposal.duration ?? 1,
                costs: proposal.cost ?? 0,
                organizationId: proposal.organizationId ?? "",
              });
            }
          })
        : Promise.resolve(),
    ])
      .catch((error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [postId, proposalId, backend.community, backend.user, reset, navigate, setValue]);

  if (loading) return <Loading />;

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>{mode === "update" ? "Edit Proposal" : "Submit a Proposal"}</PageTitle>
          {post && (
            <PageDescription>
              For{" "}
              <Link
                className={"font-medium text-foreground hover:underline"}
                to="/community/$id"
                params={{ id: postId }}
              >
                {post.title}
              </Link>
            </PageDescription>
          )}
        </PageHeading>
      </PageHeader>
      <PageContent>
        <FormWrapper className={"max-w-3xl space-y-6"} form={form} onSubmit={handleSubmit}>
          {/* Organization Selection */}
          <FormField
            control={form.control}
            name={"organizationId"}
            render={({ field, formState }) => (
              <FormItem>
                <FormLabel>Organization</FormLabel>

                <Select
                  value={field.value}
                  disabled={formState.isSubmitting || organizations.length === 0}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className={"w-full"}>
                      <SelectValue
                        placeholder={organizations.length === 0 ? "No organizations" : "Choose an organization…"}
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {organizations.map((organization) => (
                      <SelectItem key={organization.id} value={organization.id}>
                        {organization.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {organizations.length === 0 && (
                  <FormDescription>
                    Proposals come from an organization.{" "}
                    <Link className={"font-medium text-primary hover:underline"} to="/manage/organization/new">
                      Create one
                    </Link>{" "}
                    first.
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Title */}
          <FormField
            control={form.control}
            name={"title"}
            render={({ field, formState }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input value={field.value} disabled={formState.isSubmitting} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Description */}
          <FormField
            control={form.control}
            name={"description"}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <RichEditor value={field.value} onValueChange={field.onChange} />
                </FormControl>
                <FormDescription>Say what you will do, in what order, and what they get at the end.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Duration and Costs */}
          <div className={"grid items-start gap-4 sm:grid-cols-2"}>
            <FormField
              control={form.control}
              name={"duration"}
              render={({ field, formState }) => (
                <FormItem>
                  <FormLabel>Duration in Days</FormLabel>
                  <FormControl>
                    <Input
                      type={"number"}
                      min={1}
                      value={field.value}
                      disabled={formState.isSubmitting}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name={"costs"}
              render={({ field, formState }) => (
                <FormItem>
                  <FormLabel>Total Cost (USD)</FormLabel>
                  <FormControl>
                    <Input
                      type={"number"}
                      min={0}
                      step={"0.01"}
                      value={field.value}
                      disabled={formState.isSubmitting}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <Button type={"submit"} disabled={form.formState.isSubmitting || organizations.length === 0}>
            {mode === "update" ? "Save Changes" : "Submit Proposal"}
          </Button>
        </FormWrapper>
      </PageContent>
    </PageShell>
  );
}
