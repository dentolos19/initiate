import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { EyeIcon, Loader2Icon, UsersIcon } from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

import Loading from "#/components/loading";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormWrapper,
} from "#/components/ui/form";
import { FormActions, FormSection } from "#/components/ui/form-section";
import ImageField from "#/components/ui/image-field";
import { Input } from "#/components/ui/input";
import { MultiSelect } from "#/components/ui/multi-select";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { RichEditor } from "#/components/ui/rich-editor";
import useBackend from "#/hooks/use-backend";
import { useImageUpload } from "#/hooks/use-image-upload";
import industries from "#/lib/options/industries";
import { pageHead } from "#/lib/seo";

const schema = z.object({
  id: z.string(),
  imageUrl: z.string().optional(),
  bannerUrl: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Enter an organization name.")
    .max(100, "Keep the organization name under 100 characters."),
  tagline: z.string().optional(),
  tags: z.string().array(),
  description: z.string().optional(),
});

export const Route = createFileRoute("/(platform)/manage/organization/(main)/")({
  component: Page,
  head: () => pageHead("Organization Profile"),
});

function Page() {
  const backend = useBackend();
  const { organization, refreshOrganization, loading: sessionLoading } = useSession();
  const organizationId = organization?.id;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      id: "",
      imageUrl: "",
      bannerUrl: "",
      name: "",
      tagline: "",
      tags: [],
      description: "",
    },
  });

  const { reset } = form;

  const [loading, setLoading] = useState<boolean>(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadedFor, setLoadedFor] = useState<{ id: string; backend: typeof backend.organization }>();
  const requestId = useRef(0);
  const { upload, uploading } = useImageUpload<"banner" | "logo">();

  const saveOrganization = form.handleSubmit(async (values) => {
    if (!organization || loadedFor?.id !== organization.id || loadedFor.backend !== backend.organization) return;
    const currentRequest = requestId.current;

    try {
      const updatedOrganization = await backend.organization.updateOrganization(organization.id, values);
      if (currentRequest !== requestId.current) return;
      await refreshOrganization();
      if (currentRequest !== requestId.current) return;
      reset({
        ...values,
        name: updatedOrganization.name,
      });
      toast.success("Organization saved.");
    } catch (error) {
      if (currentRequest !== requestId.current) return;
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Unable to update the organization.");
    }
  });

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>, target: "banner" | "logo") => {
    const currentRequest = requestId.current;
    const url = await upload(event, target);
    // The person may have switched to another organization while the image uploaded.
    if (!url || currentRequest !== requestId.current) return;
    form.setValue(target === "logo" ? "imageUrl" : "bannerUrl", url, { shouldDirty: true });
  };

  useEffect(() => {
    if (!organizationId) return;
    let active = true;
    const request = requestId;
    request.current++;
    setLoading(true);
    setLoadFailed(false);
    const loadOrganization = backend.organization.getOrganization(organizationId).then((org) => {
      if (!active) return;
      reset({
        id: org.id,
        imageUrl: org.imageUrl ?? "",
        bannerUrl: org.bannerUrl ?? "",
        name: org.name,
        tagline: org.tagline ?? "",
        description: org.description ?? "",
        tags: org.tags ?? [],
      });
    });

    loadOrganization
      .catch((error: Error) => {
        if (!active) return;
        console.error(error);
        toast.error(error.message);
        setLoadFailed(true);
      })
      .finally(() => {
        if (!active) return;
        setLoadedFor({ id: organizationId, backend: backend.organization });
        setLoading(false);
      });
    return () => {
      active = false;
      request.current++;
    };
  }, [organizationId, backend.organization, reset]);

  if (
    sessionLoading ||
    !organization ||
    loading ||
    !loadedFor ||
    loadedFor.id !== organizationId ||
    loadedFor.backend !== backend.organization
  ) {
    return <Loading />;
  }
  if (loadFailed) {
    return (
      <Empty
        description={"Check your connection and reload the page."}
        page
        title={"We couldn't load your organization."}
      >
        <Button onClick={() => window.location.reload()}>Reload Page</Button>
      </Empty>
    );
  }

  const { isDirty, isSubmitting } = form.formState;
  const busy = isSubmitting || uploading !== undefined;

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Organization Profile</PageTitle>
          <PageDescription>This is how buyers see {organization.name}.</PageDescription>
        </PageHeading>
        <div className={"flex flex-wrap gap-2"}>
          <Button type={"button"} variant={"outline"} asChild>
            <Link to="/manage/organization/members">
              <UsersIcon />
              Members
            </Link>
          </Button>
          <Button type={"button"} variant={"outline"} asChild>
            <Link to="/organizations/$id" params={{ id: organization.id }}>
              <EyeIcon />
              View Profile
            </Link>
          </Button>
        </div>
      </PageHeader>
      <FormWrapper form={form} onSubmit={saveOrganization}>
        <FormSection description={"Images up to 5 MB."} title={"Pictures"}>
          <div className={"flex gap-4 max-sm:flex-col"}>
            <FormField
              control={form.control}
              name={"imageUrl"}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Logo</FormLabel>
                  <ImageField
                    className={"size-32"}
                    disabled={busy}
                    id={"logo"}
                    name={"Logo"}
                    uploading={uploading === "logo"}
                    value={field.value}
                    onChange={(event) => void uploadImage(event, "logo")}
                  />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={"bannerUrl"}
              render={({ field }) => (
                <FormItem className={"min-w-0 flex-1"}>
                  <FormLabel>Banner</FormLabel>
                  <ImageField
                    className={"h-32 w-full"}
                    disabled={busy}
                    id={"banner"}
                    name={"Banner"}
                    uploading={uploading === "banner"}
                    value={field.value}
                    onChange={(event) => void uploadImage(event, "banner")}
                  />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection title={"About"}>
          <FormField
            control={form.control}
            name={"name"}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} autoComplete={"organization"} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={"tagline"}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tagline</FormLabel>
                <FormControl>
                  <Input {...field} placeholder={"We connect shops to their accounting."} disabled={isSubmitting} />
                </FormControl>
                <FormDescription>One sentence about what you do.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={"tags"}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Industries</FormLabel>
                <FormControl>
                  <MultiSelect
                    disabled={isSubmitting}
                    options={industries}
                    placeholder={"Add Industry"}
                    value={field.value}
                    onValueChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={"description"}
            render={({ field }) => (
              <FormItem>
                <span className={"text-sm font-medium"}>Description</span>
                <RichEditor value={field.value} disabled={isSubmitting} onValueChange={field.onChange} />
                <FormMessage />
              </FormItem>
            )}
          />
        </FormSection>

        <FormActions>
          <Button type={"submit"} disabled={busy || !isDirty}>
            {isSubmitting && <Loader2Icon className={"animate-spin motion-reduce:animate-none"} />}
            {isSubmitting ? "Saving…" : "Save Organization"}
          </Button>
          <span className={"text-sm text-muted-foreground"} role={"status"}>
            {isDirty && !isSubmitting ? "You have unsaved changes." : ""}
          </span>
        </FormActions>
      </FormWrapper>
    </PageShell>
  );
}
