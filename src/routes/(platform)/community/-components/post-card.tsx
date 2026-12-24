import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { HeartIcon, MessageCircleIcon, ShareIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useRequireUser, useSession } from "#/components/providers/session";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { RichViewer } from "#/components/ui/custom/rich";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/hooks/use-backend";
import { CommunityPost } from "#/lib/client/community";
import { cn, formatAmount, formatCount } from "#/lib/utils";
import { sharePost } from "#/routes/(platform)/community/-components/share-post";

export default function PostCard({ post }: { post: CommunityPost }) {
  const backend = useBackend();
  const requireUser = useRequireUser();
  const { user } = useSession();

  const contentRef = useRef<HTMLDivElement>(null);
  const [clipped, setClipped] = useState<boolean>(false);
  const [liked, setLiked] = useState<boolean>(post.liked);
  const [likes, setLikes] = useState<number>(post.likes);

  const isOwner = post.userId === user?.id;

  async function handleLike() {
    if (!requireUser()) return;

    try {
      await (liked ? backend.community.unlikePost(post.id) : backend.community.likePost(post.id));
      setLiked(!liked);
      setLikes((count) => count + (liked ? -1 : 1));
    } catch (error) {
      console.error(error);
      toast.error("Could not update your like.");
    }
  }

  useLayoutEffect(() => {
    const element = contentRef.current;
    if (element) setClipped(element.scrollHeight > element.clientHeight);
  }, [post.content]);

  return (
    <article className={"relative border-b px-4 pt-5 pb-3 transition-colors hover:bg-muted/50 sm:px-6"}>
      <div className={"flex items-center gap-2 text-sm text-muted-foreground"}>
        <Avatar className={"size-6"}>
          <ImageWrapper src={post.user.imageUrl} avatar />
          <AvatarFallback className={"text-xs"}>{post.user.firstName[0]}</AvatarFallback>
        </Avatar>
        <Link
          className={"relative z-10 font-medium text-foreground hover:underline"}
          to="/users/$id"
          params={{ id: post.userId }}
        >
          {post.user.fullName}
        </Link>
        <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
      </div>

      <h2 className={"mt-3 max-w-prose text-xl leading-snug font-semibold tracking-tight text-balance"}>
        <Link
          className={
            "outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
          }
          to="/community/$id"
          params={{ id: post.id }}
        >
          {post.title}
        </Link>
      </h2>

      {(post.type === "problem" || post.tags.length > 0) && (
        <div className={"mt-2 flex flex-wrap gap-1.5"}>
          {post.type === "problem" && <Badge>Problem Statement</Badge>}
          {post.type === "problem" && !!post.budget && (
            <Badge variant={"outline"}>Budget {formatAmount(post.budget * 100, "usd")}</Badge>
          )}
          {post.tags.map((tag) => (
            <Badge key={tag} variant={"outline"}>
              {tag}
            </Badge>
          ))}
        </div>
      )}

      <div
        ref={contentRef}
        className={cn(
          "mt-3 max-h-36 max-w-prose overflow-hidden",
          clipped && "[mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]",
        )}
      >
        <RichViewer content={post.content} />
      </div>

      <div className={"relative z-10 mt-2 -ml-3 flex w-fit flex-wrap gap-x-1"}>
        <Button aria-label={formatCount(likes, "like")} aria-pressed={liked} variant={"ghost"} onClick={handleLike}>
          <HeartIcon className={cn(liked && "fill-primary text-primary")} />
          <span>{likes}</span>
        </Button>
        <Button variant={"ghost"} asChild>
          <Link
            aria-label={formatCount(post.comments, "comment")}
            to="/community/$id"
            params={{ id: post.id }}
            hash="comments"
          >
            <MessageCircleIcon />
            <span>{post.comments}</span>
          </Link>
        </Button>
        <Button variant={"ghost"} onClick={() => sharePost(post)}>
          <ShareIcon />
          <span>Share</span>
        </Button>
        {isOwner ? (
          <Button variant={"ghost"} asChild>
            <Link to="/community/manage/$id" params={{ id: post.id }}>
              Edit Post
            </Link>
          </Button>
        ) : (
          post.type === "problem" && (
            <Button className={"text-primary"} variant={"ghost"} asChild>
              <Link to="/community/$id/offer" params={{ id: post.id }}>
                Offer a Solution
              </Link>
            </Button>
          )
        )}
      </div>
    </article>
  );
}
