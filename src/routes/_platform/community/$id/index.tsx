import { createFileRoute } from "@tanstack/react-router";
import { EditIcon, HeartIcon, ShareIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { RichViewer } from "#/components/ui/custom/rich";
import Empty from "#/components/ui/empty";
import { PageShell } from "#/components/ui/page";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/lib/backend/client";
import { CommunityPost } from "#/lib/backend/connectors/community";
import Link, { useParams } from "#/lib/navigation";
import { useRequireUser, useSession } from "#/lib/providers/session";
import { cn, formatAmount, formatCount, formatDate } from "#/lib/utils";
import CommentSection from "#/routes/_platform/community/$id/-components/comment-section";
import ProposalSection from "#/routes/_platform/community/$id/-components/proposal-section";
import { sharePost } from "#/routes/_platform/community/-components/share-post";

export const Route = createFileRoute("/_platform/community/$id/")({ component: Page });

function Page() {
  const backend = useBackend();
  const params = useParams();
  const requireUser = useRequireUser();
  const session = useSession();

  const id = params.id as string;

  const [loading, setLoading] = useState<boolean>(true);
  const [post, setPost] = useState<CommunityPost>();

  async function handleLike() {
    if (!post || !requireUser()) return;

    const liked = !post.liked;
    try {
      await (liked ? backend.community.likePost(post.id) : backend.community.unlikePost(post.id));
      setPost({ ...post, liked, likes: post.likes + (liked ? 1 : -1) });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not update your like.");
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPost(undefined);
    backend.community
      .getPost(id)
      .then((post) => {
        if (active) setPost(post);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, backend.community]);

  if (loading) return <Loading />;

  if (!post) {
    return (
      <Empty page title={"Post not found"} description={"It may have been deleted, or the link may be wrong."}>
        <Button asChild>
          <Link href={"/community"}>Go to Community</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <PageShell>
      <article className={"border-b px-4 py-6 sm:px-6"}>
        <div className={"max-w-prose"}>
          <h1 className={"text-2xl leading-tight font-bold tracking-tight text-balance break-words sm:text-3xl"}>
            {post.title}
          </h1>
          <div className={"mt-4 flex items-center gap-3"}>
            <Avatar className={"size-10"}>
              <ImageWrapper src={post.user.imageUrl} avatar />
              <AvatarFallback>{post.user.firstName[0]}</AvatarFallback>
            </Avatar>
            <div className={"min-w-0 text-sm"}>
              <Link className={"font-medium hover:underline"} href={`/users/${post.user.id}`}>
                {post.user.fullName}
              </Link>
              <p className={"text-muted-foreground"}>
                {[formatDate(post.createdAt), post.user.tagline].filter(Boolean).join(", ")}
              </p>
            </div>
          </div>

          {(post.type === "problem" || post.tags.length > 0) && (
            <div className={"mt-4 flex flex-wrap gap-1.5"}>
              {post.type === "problem" && <Badge>Problem Statement</Badge>}
              {post.tags.map((tag) => (
                <Link key={tag} href={`/community?topic=${encodeURIComponent(tag)}`}>
                  <Badge variant={"outline"} className={"hover:bg-accent"}>
                    {tag}
                  </Badge>
                </Link>
              ))}
            </div>
          )}

          {post.type === "problem" && (!!post.budget || post.deadline) && (
            <dl className={"mt-5 flex flex-wrap gap-x-10 gap-y-3 border-y py-3 text-sm"}>
              {!!post.budget && (
                <div>
                  <dt className={"text-muted-foreground"}>Budget</dt>
                  <dd className={"mt-0.5 text-lg font-semibold tabular-nums"}>
                    {formatAmount(post.budget * 100, "usd")}
                  </dd>
                </div>
              )}
              {post.deadline && (
                <div>
                  <dt className={"text-muted-foreground"}>Needed By</dt>
                  <dd className={"mt-0.5 text-lg font-semibold"}>{formatDate(post.deadline)}</dd>
                </div>
              )}
            </dl>
          )}

          {post.imageUrl && (
            <ImageWrapper className={"mt-5 max-h-96 w-full rounded-lg border"} src={post.imageUrl} alt={""} />
          )}
          <div className={"mt-5"}>
            <RichViewer content={post.content} />
          </div>

          <div className={"mt-6 flex flex-wrap gap-2"}>
            <Button aria-pressed={post.liked} variant={"outline"} onClick={handleLike}>
              <HeartIcon className={cn(post.liked && "fill-primary text-primary")} />
              <span>{formatCount(post.likes, "like")}</span>
            </Button>
            <Button variant={"outline"} onClick={() => sharePost(post)}>
              <ShareIcon />
              <span>Share</span>
            </Button>
            {post.user.id === session.user?.id && (
              <Button variant={"outline"} asChild>
                <Link href={`/community/manage/${post.id}`}>
                  <EditIcon />
                  <span>Edit Post</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </article>

      {post.type === "problem" && <ProposalSection data={post} />}
      <CommentSection data={post} />
    </PageShell>
  );
}
