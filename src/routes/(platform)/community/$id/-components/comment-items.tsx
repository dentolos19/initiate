import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { type KeyboardEvent, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "#/components/ui/avatar";
import { Button } from "#/components/ui/button";
import { Textarea } from "#/components/ui/textarea";
import useBackend from "#/hooks/use-backend";
import type { CommunityComment } from "#/lib/client/community";
import type { User } from "#/lib/client/schema";
import { cn } from "#/lib/utils";

type CommentActions = {
  currentUser: User | null | undefined;
  onDeleteComment: (commentId: string) => void;
  onReplyAdded: (parentId: string, reply: CommunityComment) => void;
  postId: string;
};

function isSubmitShortcut(event: KeyboardEvent) {
  return event.key === "Enter" && (event.metaKey || event.ctrlKey);
}

function CommentThread(props: CommentActions & { comment: CommunityComment; level: number }) {
  const { comment, level, ...actions } = props;
  const { currentUser, onDeleteComment, onReplyAdded, postId } = actions;
  const backend = useBackend();

  const [content, setContent] = useState(comment.content);
  const [reply, setReply] = useState("");
  const [replying, setReplying] = useState(false);
  const [posting, setPosting] = useState(false);
  const [draft, setDraft] = useState(comment.content);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  async function postReply() {
    if (!reply.trim()) return;
    setPosting(true);
    try {
      onReplyAdded(comment.id, await backend.community.replyToComment(postId, comment.id, reply.trim()));
      setReply("");
      setReplying(false);
    } catch (error) {
      console.error("Failed to post reply:", error);
      toast.error("Could not post your reply.");
    } finally {
      setPosting(false);
    }
  }

  function toggleReply() {
    setReplying(!replying);
    setReply("");
  }

  function setEditor(open: boolean) {
    setEditing(open);
    setDraft(content);
  }

  async function saveEdit() {
    if (!draft.trim() || draft === content) {
      setEditor(false);
      return;
    }
    setSaving(true);
    try {
      await backend.community.updateComment(comment.id, draft.trim());
      setContent(draft.trim());
      setEditing(false);
    } catch (error) {
      console.error("Failed to update comment:", error);
      toast.error("Could not save your comment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={cn(level === 1 && "ml-4 border-l pl-4 sm:ml-10")}>
      <div className={"flex items-start gap-3"}>
        <Avatar>
          <AvatarImage src={comment.user.imageUrl} />
          <AvatarFallback className={"text-xs"}>{comment.user.firstName[0]}</AvatarFallback>
        </Avatar>
        <div className={"min-w-0 flex-1"}>
          <div className={"flex flex-wrap items-baseline gap-x-2"}>
            <Link className={"text-sm font-medium hover:underline"} to="/users/$id" params={{ id: comment.user.id }}>
              {comment.user.fullName}
            </Link>
            <span className={"text-xs text-muted-foreground"}>
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            </span>
          </div>

          {editing ? (
            <div className={"mt-2"}>
              <Textarea
                aria-label={"Edit Comment"}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (!isSubmitShortcut(event) && event.key !== "Escape") return;
                  event.preventDefault();
                  if (event.key === "Escape") setEditor(false);
                  else void saveEdit();
                }}
                disabled={saving}
                autoFocus
              />
              <div className={"mt-2 flex gap-2"}>
                <Button size={"sm"} onClick={saveEdit} disabled={saving || !draft.trim()}>
                  Save Changes
                </Button>
                <Button size={"sm"} variant={"ghost"} onClick={() => setEditor(false)} disabled={saving}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className={"mt-0.5 text-sm leading-relaxed break-words whitespace-pre-line"}>
              {level > 1 && comment.replyingTo && (
                <span className={"font-medium text-primary"}>@{comment.replyingTo.firstName} </span>
              )}
              {content}
            </p>
          )}

          {currentUser && !editing && (
            <div className={"mt-0.5 -ml-2 flex gap-1 text-muted-foreground [&_button]:px-2 [&_button]:text-xs"}>
              <Button variant={"ghost"} size={"sm"} aria-expanded={replying} onClick={toggleReply}>
                {replying ? "Cancel Reply" : "Reply"}
              </Button>
              {currentUser.id === comment.user.id && (
                <>
                  <Button variant={"ghost"} size={"sm"} onClick={() => setEditor(true)}>
                    Edit
                  </Button>
                  <Button variant={"ghost"} size={"sm"} onClick={() => onDeleteComment(comment.id)}>
                    Delete
                  </Button>
                </>
              )}
            </div>
          )}

          {replying && !editing && (
            <div className={"mt-1"}>
              <Textarea
                aria-label={`Reply to ${comment.user.firstName}`}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                onKeyDown={(event) => {
                  if (!isSubmitShortcut(event)) return;
                  event.preventDefault();
                  void postReply();
                }}
                placeholder={`Reply to ${comment.user.firstName}…`}
                autoFocus
              />
              <Button className={"mt-2"} size={"sm"} onClick={postReply} disabled={posting || !reply.trim()}>
                {posting ? "Posting…" : "Post Reply"}
              </Button>
            </div>
          )}
        </div>
      </div>
      {comment.replies && comment.replies.length > 0 && (
        <div className={"mt-4 space-y-4"}>
          {comment.replies.map((reply) => (
            <CommentThread key={reply.id} comment={reply} level={level + 1} {...actions} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentItems({ comments, ...actions }: CommentActions & { comments: CommunityComment[] }) {
  return (
    <div className={"space-y-6"}>
      {comments
        .filter((comment) => !comment.commentId)
        .map((comment) => (
          <CommentThread key={comment.id} comment={comment} level={0} {...actions} />
        ))}
    </div>
  );
}
