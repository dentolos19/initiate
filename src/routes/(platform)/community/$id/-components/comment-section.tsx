import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { usePrompt } from "#/components/providers/prompt";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import { Textarea } from "#/components/ui/textarea";
import useBackend from "#/hooks/use-backend";
import { CommunityComment, CommunityPost } from "#/lib/client/community";
import { formatCount } from "#/lib/utils";
import Section from "#/routes/(platform)/-components/section";
import CommentItems from "#/routes/(platform)/community/$id/-components/comment-items";

export default function CommentSection(props: { data: CommunityPost }) {
  const backend = useBackend();
  const { user } = useSession();
  const { confirm } = usePrompt();

  const [loading, setLoading] = useState<boolean>(true);
  const [comment, setNewComment] = useState<string>("");
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [postingComment, setPostingComment] = useState(false);

  async function handleReplyAdded(parentId: string, reply: CommunityComment) {
    function addReplyRecursive(list: CommunityComment[]): CommunityComment[] {
      return list.map((c) => {
        if (c.id === parentId) {
          return {
            ...c,
            replies: c.replies ? [reply, ...c.replies] : [reply],
          };
        } else if (c.replies && c.replies.length > 0) {
          return {
            ...c,
            replies: addReplyRecursive(c.replies),
          };
        }
        return c;
      });
    }
    setComments((prev) => addReplyRecursive(prev));
  }

  async function handleComment() {
    if (!comment.trim()) return;

    setPostingComment(true);
    try {
      const newTopComment = await backend.community.postComment(props.data.id, comment.trim());
      setComments((prev) => [newTopComment, ...prev]);
      setNewComment("");
    } catch (error) {
      console.error("Failed to post comment:", error);
      toast.error("Could not post your comment.");
    } finally {
      setPostingComment(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!(await confirm("This cannot be undone.", "Delete Comment?", "Delete"))) return;

    try {
      await backend.community.deleteComment(commentId);

      const removeCommentRecursive = (list: CommunityComment[], id: string): CommunityComment[] => {
        return list
          .map((comment) => {
            if (comment.replies && comment.replies.length > 0) {
              comment.replies = removeCommentRecursive(comment.replies, id);
            }
            return comment;
          })
          .filter((comment) => comment.id !== id);
      };

      setComments((prev) => removeCommentRecursive(prev, commentId));
      toast.success("Comment deleted.");
    } catch (error) {
      console.error("Failed to delete comment", error);
      toast.error("Could not delete your comment.");
    }
  }

  useEffect(() => {
    setLoading(true);
    backend.community
      .getCommentThread(props.data.id)
      .then((comments) => {
        setComments(comments.comments);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [backend.community, props.data.id]);

  const total = comments.reduce(function count(sum: number, comment): number {
    return (comment.replies ?? []).reduce(count, sum + 1);
  }, 0);

  return (
    <div id={"comments"}>
      <Section title={"Comments"} description={total > 0 ? formatCount(total, "comment") : undefined}>
        <div className={"max-w-prose"}>
          {user ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleComment();
              }}
            >
              <Textarea
                aria-label={"Comment"}
                className={"min-h-20"}
                disabled={postingComment}
                placeholder={"Write a comment…"}
                value={comment}
                onChange={(event) => setNewComment(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
                  event.preventDefault();
                  void handleComment();
                }}
              />
              <Button className={"mt-2"} type={"submit"} disabled={postingComment || !comment.trim()}>
                {postingComment ? "Posting…" : "Post Comment"}
              </Button>
            </form>
          ) : (
            <p className={"text-sm text-muted-foreground"}>
              <Link
                className={"font-medium text-primary hover:underline"}
                to="/auth"
                search={{ redirect: `/community/${props.data.id}` }}
              >
                Sign in
              </Link>{" "}
              to write a comment.
            </p>
          )}

          <div className={"mt-6"}>
            {loading && <Skeleton className={"h-20 w-full"} />}
            {!loading && comments.length === 0 && <p className={"text-sm text-muted-foreground"}>No comments yet.</p>}
            {comments.length > 0 && (
              <CommentItems
                postId={props.data.id}
                currentUser={user}
                comments={comments}
                onReplyAdded={handleReplyAdded}
                onDeleteComment={handleDeleteComment}
              />
            )}
          </div>
        </div>
      </Section>
    </div>
  );
}
