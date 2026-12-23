import { formatDistanceToNow } from "date-fns";
import { HeartIcon, HeartPulseIcon, MessageCircleIcon, PencilRulerIcon, ShareIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "#/components/ui/card";
import { RichViewer } from "#/components/ui/custom/rich";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/lib/backend/client";
import { CommunityPost } from "#/lib/backend/connectors/community";
import Link, { useRouter } from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";
import { cn } from "#/lib/utils";

interface PostCardProps {
  post: CommunityPost;
}

export default function PostCard({ post }: PostCardProps) {
  const backend = useBackend();
  const router = useRouter();
  const session = useSession();

  const contentRef = useRef<HTMLDivElement>(null);

  const [shouldShowMask, setShouldShowMask] = useState(false);
  const [liked, setLiked] = useState<boolean>(post.liked);
  const [likeCount, setLikeCount] = useState<number>(post.likes);
  const [commentCount, setCommentCount] = useState<number>(0);

  const timeAgo = formatDistanceToNow(new Date(post.createdAt), { addSuffix: true });
  const maxheight = 256;

  function handleLike(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    if (liked) {
      backend.community
        .unlikePost(post.id)
        .then(() => {
          setLiked(false);
          setLikeCount((prev) => Math.max(0, prev - 1));
        })
        .catch((error: Error) => {
          console.error(error);
          toast.error("Failed to unlike post.");
        });
    } else {
      backend.community
        .likePost(post.id)
        .then(() => {
          setLiked(true);
          setLikeCount((prev) => prev + 1);
        })
        .catch((error: Error) => {
          console.error(error);
          toast.error("Failed to like post.");
        });
    }
  }

  function handleComment(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    router.push(`/community/${post.id}`);
  }

  async function handleShare(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    const url = `${window.location.origin}/community/${post.id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title,
          text: `${post.title} – Check out this post`,
          url,
        });
        toast.success("Post shared successfully.");
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error(error);
      toast.error("Failed to share post.");
    }
  }

  function handleManage(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    if (post.userId !== session?.user?.id) {
      toast.error("You can only manage your own posts.");
      return;
    }

    router.push(`/community/manage/${post.id}`);
  }

  function handleOffer(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    if (post.userId !== session?.user?.id) {
      toast.error("You cannot provide a solution to your own problem.");
      return;
    }

    router.push(`/community/${post.id}/offer`);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      if (contentRef.current) {
        const element = contentRef.current;
        const hasOverflow = element.scrollHeight > maxheight || element.scrollHeight > element.clientHeight;
        setShouldShowMask(hasOverflow);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [post.content]);

  useEffect(() => {
    setCommentCount(post.comments);
  }, [post.comments]);

  return (
    <Card className={"gap-2"}>
      <Link className={"flex min-w-0 flex-col gap-2"} href={`/community/${post.id}`}>
        <CardHeader>
          <div className={"flex justify-between"}>
            <div className={"flex items-center gap-1.5"}>
              <Avatar className={"size-4"}>
                <ImageWrapper src={post.user.imageUrl} avatar />
                <AvatarFallback>{post.user.firstName[0]}</AvatarFallback>
              </Avatar>
              <span className={"text-xs text-muted-foreground"}>
                {post.user.firstName} {post.user.lastName}
              </span>
            </div>
            <div className={"text-xs text-muted-foreground"}>{timeAgo}</div>
          </div>
          <h2 className={"text-2xl font-medium"}>{post.title}</h2>
          {(post.type !== "general" || post.tags.length > 0) && (
            <div className={"flex flex-wrap gap-2"}>
              {post.type === "problem" && <Badge>Problem Statement</Badge>}
              {post.tags.map((tag) => (
                <Badge key={tag} variant={"outline"}>
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div
            ref={contentRef}
            className={cn(
              "relative max-h-64 overflow-hidden",
              shouldShowMask && "[mask-image:linear-gradient(to_bottom,black_85%,transparent_100%)]",
            )}
          >
            <RichViewer content={post.content} />
          </div>
        </CardContent>
      </Link>
      <CardFooter className={"[&>*]:flex-1"}>
        <Button
          aria-label={`Like, ${likeCount} so far`}
          aria-pressed={liked}
          variant={"ghost"}
          size={"lg"}
          onClick={handleLike}
        >
          <HeartIcon className={cn(liked && "fill-red-400 text-red-400")} />
          <span className={"max-lg:hidden"}>{likeCount} Likes</span>
        </Button>
        <Button variant={"ghost"} size={"lg"} aria-label={`Comments, ${commentCount} so far`} onClick={handleComment}>
          <MessageCircleIcon />
          <span className={"max-lg:hidden"}>{commentCount} Comments</span>
        </Button>
        <Button variant={"ghost"} size={"lg"} aria-label="Share" onClick={handleShare}>
          <ShareIcon />
          <span className={"max-lg:hidden"}>Share</span>
        </Button>
        {post.userId === session?.user?.id ? (
          <Button variant={"ghost"} size={"lg"} aria-label="Manage Post" onClick={handleManage}>
            <PencilRulerIcon />
            <span className={"max-lg:hidden"}>Manage</span>
          </Button>
        ) : (
          <>
            {post.type === "problem" && (
              <Button variant={"ghost"} size={"lg"} aria-label="Provide Solution" onClick={handleOffer}>
                <HeartPulseIcon />
                <span className={"max-lg:hidden"}>Provide Solution</span>
              </Button>
            )}
          </>
        )}
      </CardFooter>
    </Card>
  );
}
