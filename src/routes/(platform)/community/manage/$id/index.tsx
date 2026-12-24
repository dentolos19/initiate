import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { LightbulbIcon, SparklesIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

import Loading from "#/components/loading";
import { useAdvisor } from "#/components/providers/advisor";
import { usePrompt } from "#/components/providers/prompt";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import { RichEditor } from "#/components/ui/custom/rich";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { Input } from "#/components/ui/input";
import {
  Tags,
  TagsContent,
  TagsEmpty,
  TagsGroup,
  TagsInput,
  TagsItem,
  TagsList,
  TagsTrigger,
  TagsValue,
} from "#/components/ui/kibo/tags";
import { PageContent, PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import FormWrapper from "#/components/ui/wrappers/form";
import useBackend from "#/hooks/use-backend";
import useSearchParams from "#/hooks/use-search-params";
import { getSession } from "#/lib/auth/auth.functions";
import type { CommunityPost } from "#/lib/client/community";
import topicsValues from "#/lib/options/topics";
import { notifyLoading } from "#/lib/utils";

const schema = z.object({
  title: z.string().trim().min(1, "Enter a title."),
  type: z.string().default("general"),
  tags: z.string().array(),
  content: z.string().min(1, "Write something first."),

  // Problems
  budget: z.number().min(0, "Enter 0 or more.").optional(),
  dueAt: z.string().datetime().optional(),
});

export const Route = createFileRoute("/(platform)/community/manage/$id/")({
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
  const { reset } = form;
  const { user } = useSession();
  const { confirm } = usePrompt();
  const advisor = useAdvisor();

  const id = params.id as string;
  const mode = id === "new" ? "create" : "update";
  const type = form.watch("type");
  const initialType = searchParams.get("type") === "problem" ? "problem" : "general";

  const [loading, setLoading] = useState<boolean>(false);
  const [tag, setTag] = useState<string>("");
  const [post, setPost] = useState<CommunityPost | null>(null);

  const handleSubmit = form.handleSubmit(async (data) => {
    try {
      const post = await notifyLoading(
        mode === "create" ? "Publishing post…" : "Saving post…",
        mode === "create" ? backend.community.createPost(data) : backend.community.updatePost(id, data),
      );
      toast.success(mode === "create" ? "Post published." : "Post saved.");
      navigate({ to: "/community/$id", params: { id: post.id } });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not save your post.");
    }
  });

  const handleDelete = async () => {
    if (mode !== "update") return;
    if (!(await confirm("Your post and its comments are deleted. This cannot be undone.", "Delete Post?", "Delete")))
      return;

    try {
      await notifyLoading("Deleting post…", backend.community.deletePost(id));
      toast.success("Post deleted.");
      navigate({ to: "/community" });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not delete your post.");
    }
  };

  const handleAdviseStructure = () => {
    advisor.askAdvisorWithSummaryCallback(
      "Help me structure my problem statement for maximum clarity and effectiveness. I need guidance on how to present my problem in a way that attracts the right solutions and proposals.",
      (summary) => {
        form.setValue("content", summary);
      },
    );
  };

  const handleGenerateDraftFromChat = async () => {
    if (advisor.messages.length <= 1) {
      toast.error("Talk to the advisor first, then generate a draft.");
      return;
    }

    await advisor.generateSummaryAndApply((summary) => {
      form.setValue("content", summary);
    });
  };

  const handleEnhanceContent = async () => {
    const currentContent = form.getValues("content");
    const currentTitle = form.getValues("title");
    const currentBudget = form.getValues("budget");

    if (!currentContent || currentContent.trim() === "") {
      toast.error("Write a first draft, then improve it.");
      return;
    }

    try {
      const improved = await notifyLoading(
        "Improving your draft…",
        backend.ai.enhanceProblemStatement(currentContent, currentTitle, currentBudget),
      );
      form.setValue("content", improved.replace(/```html([\s\S]*?)```/g, "$1").trim());
      toast.success("Draft improved. Check it before you publish.");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not improve your draft.");
    }
  };

  useEffect(() => {
    setLoading(true);
    if (mode === "create") {
      reset({
        title: "",
        tags: [],
        type: initialType,
        content: "",

        // Problems
        budget: undefined,
      });
      setLoading(false);
    } else {
      backend.community
        .getPost(id)
        .then((post) => {
          setPost(post);
          reset({
            title: post.title,
            tags: post.tags || [],
            type: post.type,
            content: post.content,

            // Problems
            budget: post.budget || undefined,
          });
        })
        .catch((error) => {
          console.error(error);
          toast.error(error.message);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [id, mode, backend.community, initialType, reset]);

  if (loading) return <Loading />;

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>{mode === "update" ? "Edit Post" : type === "problem" ? "Post a Problem" : "New Post"}</PageTitle>
          <PageDescription>
            {type === "problem"
              ? "Describe a problem, and providers can send you proposals."
              : "Share a question or something you learned."}
          </PageDescription>
        </PageHeading>
        {mode === "update" && post && post.userId === user?.id && (
          <Button
            type={"button"}
            variant={"outline"}
            className={"text-destructive"}
            disabled={form.formState.isSubmitting}
            onClick={handleDelete}
          >
            Delete Post
          </Button>
        )}
      </PageHeader>
      <PageContent>
        <FormWrapper className={"max-w-3xl space-y-6"} form={form} onSubmit={handleSubmit}>
          {/* Title */}
          <FormField
            control={form.control}
            name={"title"}
            render={({ field, formState }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value} disabled={formState.isSubmitting} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Tags */}
          <FormField
            control={form.control}
            name={"tags"}
            render={({ field, formState }) => (
              <FormItem>
                <FormLabel>Tags</FormLabel>
                <FormControl>
                  <Tags>
                    <TagsTrigger>
                      {field.value?.map((tag) => (
                        <TagsValue
                          key={tag}
                          variant={"outline"}
                          onRemove={() => field.onChange(field.value?.filter((item) => item !== tag))}
                        >
                          {tag}
                        </TagsValue>
                      ))}
                    </TagsTrigger>
                    <TagsContent>
                      <TagsInput placeholder={"Search tag…"} disabled={formState.isSubmitting} onValueChange={setTag} />
                      <TagsList>
                        <TagsEmpty>
                          <button
                            type="button"
                            disabled={formState.isSubmitting || field.value?.includes(tag)}
                            onClick={() => {
                              const value = tag.trim();
                              if (!value || field.value?.includes(value)) return;
                              field.onChange([...field.value, value]);
                              setTag("");
                            }}
                          >
                            Add “{tag}”
                          </button>
                        </TagsEmpty>
                        <TagsGroup>
                          {topicsValues.map((tag) => (
                            <TagsItem
                              key={tag}
                              disabled={formState.isSubmitting || field.value?.includes(tag)}
                              onSelect={() => {
                                if (field.value?.includes(tag)) return;
                                field.onChange([...field.value, tag]);
                              }}
                            >
                              {tag}
                            </TagsItem>
                          ))}
                        </TagsGroup>
                      </TagsList>
                    </TagsContent>
                  </Tags>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Type */}
          <FormField
            control={form.control}
            name={"type"}
            render={({ field, formState }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>

                <Select
                  value={field.value}
                  disabled={formState.isSubmitting || mode === "update"}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className={"w-full"}>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={"general"}>General Discussion</SelectItem>
                    <SelectItem value={"problem"}>Problem Statement</SelectItem>
                  </SelectContent>
                </Select>

                <FormMessage />
              </FormItem>
            )}
          />

          {type === "problem" && (
            <>
              <FormField
                control={form.control}
                name={"budget"}
                render={({ field, formState }) => (
                  <FormItem>
                    <FormLabel>Budget (USD)</FormLabel>
                    <FormControl>
                      <Input
                        type={"number"}
                        min={0}
                        value={field.value ?? ""}
                        disabled={formState.isSubmitting}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* AI Advisor Button */}
              <div className={"flex flex-wrap gap-2"}>
                <Button
                  type={"button"}
                  variant={"outline"}
                  onClick={handleAdviseStructure}
                  disabled={form.formState.isSubmitting}
                >
                  <LightbulbIcon />
                  <span>Ask the AI Advisor</span>
                </Button>
                <Button
                  type={"button"}
                  variant={"outline"}
                  onClick={handleEnhanceContent}
                  disabled={form.formState.isSubmitting}
                >
                  <SparklesIcon />
                  <span>Improve My Draft</span>
                </Button>
                {advisor.messages.length > 1 && (
                  <Button
                    type={"button"}
                    variant={"outline"}
                    onClick={handleGenerateDraftFromChat}
                    disabled={form.formState.isSubmitting}
                  >
                    <SparklesIcon />
                    <span>Draft from Advisor Chat</span>
                  </Button>
                )}
              </div>
            </>
          )}

          {/* Content */}
          <FormField
            control={form.control}
            name={"content"}
            render={({ field, formState }) => (
              <FormItem>
                <FormLabel>{type === "problem" ? "Problem" : "Post"}</FormLabel>
                <FormControl>
                  <RichEditor value={field.value} disabled={formState.isSubmitting} onValueChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type={"submit"} disabled={form.formState.isSubmitting}>
            {mode === "create" ? "Publish Post" : "Save Changes"}
          </Button>
        </FormWrapper>
      </PageContent>
    </PageShell>
  );
}
