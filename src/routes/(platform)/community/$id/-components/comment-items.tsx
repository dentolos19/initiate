import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import { Button } from "#/components/ui/button";
import { Textarea } from "#/components/ui/textarea";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/hooks/use-backend";
import { CommunityComment } from "#/lib/client/community";
import { User } from "#/lib/client/schema";
import { cn } from "#/lib/utils";

interface CommentsProps {
  comments: CommunityComment[];
  postId: string;
  onReplyAdded?: (parentId: string, reply: CommunityComment) => void;
  onDeleteComment?: (commentId: string) => void;
  onCommentUpdated?: (commentId: string, newContent: string) => void;
  currentUser?: User | null;
}

function CommentThread({
  comment,
  postId,
  onReplyAdded,
  onDeleteComment,
  onCommentUpdated,
  currentUser,
  level = 0,
}: {
  comment: CommunityComment;
  postId: string;
  onReplyAdded?: (parentId: string, reply: CommunityComment) => void;
  onDeleteComment?: (commentId: string) => void;
  onCommentUpdated?: (commentId: string, newContent: string) => void;
  currentUser?: User | null;
  level?: number;
}) {
  const [reply, setReply] = useState("");
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [posting, setPosting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [updating, setUpdating] = useState(false);
  const backend = useBackend();
  const timeAgo = formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true });

  const handleReply = function handleSubmitReply() {
    if (!reply.trim()) return;
    setPosting(true);

    backend.community
      .replyToComment(postId, comment.id, reply.trim())
      .then(function handleReplySuccess(newReply) {
        if (onReplyAdded) {
          onReplyAdded(comment.id, newReply);
        }
        setReply("");
        setShowReplyBox(false);
      })
      .catch(function handleReplyError(error) {
        console.error("Failed to post reply:", error);
        toast.error("Could not post your reply.");
      })
      .finally(function cleanupPosting() {
        setPosting(false);
      });
  };

  const [localContent, setLocalContent] = useState(comment.content);

  const handleUpdateComment = function handleCommentUpdate() {
    if (!editContent.trim() || editContent === localContent) {
      setIsEditing(false);
      setEditContent(localContent);
      return;
    }

    setUpdating(true);
    const updatedContent = editContent.trim();

    backend.community
      .updateComment(comment.id, updatedContent)
      .then(function handleUpdateSuccess() {
        // Update local state immediately for UI responsiveness
        setLocalContent(updatedContent);

        if (onCommentUpdated) {
          onCommentUpdated(comment.id, updatedContent);
        }
        setIsEditing(false);
      })
      .catch(function handleUpdateError(error) {
        console.error("Failed to update comment:", error);
        toast.error("Could not save your comment.");
      })
      .finally(function cleanupUpdating() {
        setUpdating(false);
      });
  };

  const handleReplyKeyDown = function handleReplyEnterKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleReply();
    }
  };

  const handleEditKeyPress = function handleEditEnterKeyPress(e: React.KeyboardEvent) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleUpdateComment();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
    }
  };

  const toggleReplyBox = function handleToggleReplyBox() {
    setShowReplyBox(!showReplyBox);
    if (showReplyBox) {
      setReply("");
    }
  };

  const startEdit = function handleStartEdit() {
    setIsEditing(true);
    setEditContent(localContent);
  };

  const cancelEdit = function handleCancelEdit() {
    setIsEditing(false);
    setEditContent(localContent);
  };

  const isCurrentUserComment = currentUser && currentUser.id === comment.user.id;

  return (
    <div className={cn(level === 1 && "ml-4 border-l pl-4 sm:ml-10")}>
      <div className={"flex items-start gap-3"}>
        <Avatar>
          <ImageWrapper src={comment.user.imageUrl} avatar />
          <AvatarFallback className={"text-xs"}>{comment.user.firstName[0]}</AvatarFallback>
        </Avatar>
        <div className={"min-w-0 flex-1"}>
          <div className={"flex flex-wrap items-baseline gap-x-2"}>
            <Link className={"text-sm font-medium hover:underline"} to="/users/$id" params={{ id: comment.user.id }}>
              {comment.user.fullName}
            </Link>
            <span className={"text-xs text-muted-foreground"}>{timeAgo}</span>
          </div>

          {isEditing ? (
            <div className={"mt-2"}>
              <Textarea
                aria-label={"Edit Comment"}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onKeyDown={handleEditKeyPress}
                disabled={updating}
                autoFocus
              />
              <div className={"mt-2 flex gap-2"}>
                <Button size={"sm"} onClick={handleUpdateComment} disabled={updating || !editContent.trim()}>
                  Save Changes
                </Button>
                <Button size={"sm"} variant={"ghost"} onClick={cancelEdit} disabled={updating}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className={"mt-0.5 text-sm leading-relaxed break-words whitespace-pre-line"}>
              {level > 1 && comment.replyingTo && (
                <span className={"font-medium text-primary"}>@{comment.replyingTo.firstName} </span>
              )}
              {localContent}
            </p>
          )}

          {currentUser && !isEditing && (
            <div className={"mt-0.5 -ml-2 flex gap-1 text-muted-foreground [&_button]:px-2 [&_button]:text-xs"}>
              <Button variant={"ghost"} size={"sm"} aria-expanded={showReplyBox} onClick={toggleReplyBox}>
                {showReplyBox ? "Cancel Reply" : "Reply"}
              </Button>
              {isCurrentUserComment && (
                <>
                  <Button variant={"ghost"} size={"sm"} onClick={startEdit}>
                    Edit
                  </Button>
                  <Button variant={"ghost"} size={"sm"} onClick={() => onDeleteComment?.(comment.id)}>
                    Delete
                  </Button>
                </>
              )}
            </div>
          )}

          {showReplyBox && !isEditing && (
            <div className={"mt-1"}>
              <Textarea
                aria-label={`Reply to ${comment.user.firstName}`}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={handleReplyKeyDown}
                placeholder={`Reply to ${comment.user.firstName}…`}
                autoFocus
              />
              <Button className={"mt-2"} size={"sm"} onClick={handleReply} disabled={posting || !reply.trim()}>
                {posting ? "Posting…" : "Post Reply"}
              </Button>
            </div>
          )}
        </div>
      </div>
      {comment.replies && comment.replies.length > 0 && (
        <div className={"mt-4 space-y-4"}>
          {comment.replies.map((replyComment) => (
            <CommentThread
              key={replyComment.id}
              comment={replyComment}
              postId={postId}
              onReplyAdded={onReplyAdded}
              onDeleteComment={onDeleteComment}
              onCommentUpdated={onCommentUpdated}
              currentUser={currentUser}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentItems({
  comments,
  postId,
  onReplyAdded,
  onDeleteComment,
  onCommentUpdated,
  currentUser,
}: CommentsProps) {
  return (
    <div className={"space-y-6"}>
      {comments
        .filter((comment) => !comment.commentId)
        .map((comment) => (
          <CommentThread
            key={comment.id}
            comment={comment}
            postId={postId}
            onReplyAdded={onReplyAdded}
            onDeleteComment={onDeleteComment}
            onCommentUpdated={onCommentUpdated}
            currentUser={currentUser}
            level={0}
          />
        ))}
    </div>
  );
}
