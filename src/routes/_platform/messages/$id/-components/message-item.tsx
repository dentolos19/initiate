import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";

import { Button } from "#/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import type { Message } from "#/lib/backend/connectors/messages";
import { cn } from "#/lib/utils";
import { formatTime } from "#/routes/_platform/messages/-components/rooms";

import { MessageAttachment } from "./message-attachment";

/** One message. `mine` can be changed, and `side` tells people apart when a whole organization replies. */
export function MessageItem(props: {
  author?: string;
  message: Message;
  mine: boolean;
  onDelete: () => void;
  onEdit: () => void;
  side: "left" | "right";
}) {
  const { author, message, mine, side } = props;
  const text = message.content?.trim();
  const isRight = side === "right";
  // Both times are set separately when a message is sent, so a small gap is not an edit.
  const isEdited = Date.parse(message.updatedAt) - Date.parse(message.createdAt) > 1000;

  return (
    <li className={cn("group flex items-end gap-1", isRight && "flex-row-reverse")}>
      <div className={cn("flex max-w-[min(34rem,82%)] min-w-0 flex-col gap-1", isRight && "items-end")}>
        {author && <span className={"px-1 text-xs text-muted-foreground"}>{author}</span>}
        {text && (
          <p
            className={cn(
              "w-fit max-w-full rounded-lg px-3 py-2 text-sm leading-6 wrap-anywhere whitespace-pre-wrap",
              mine
                ? "bg-primary text-primary-foreground"
                : isRight
                  ? "bg-accent text-accent-foreground"
                  : "bg-secondary",
            )}
          >
            {text}
          </p>
        )}
        {message.attachments.map((attachment) => (
          <MessageAttachment key={attachment.id} attachment={attachment} />
        ))}
        <time className={"px-1 text-xs text-muted-foreground"} dateTime={message.createdAt}>
          {formatTime(message.createdAt)}
          {isEdited && ", edited"}
        </time>
      </div>

      {mine && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label={"Message Options"}
              className={
                "mb-5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"
              }
              size={"icon"}
              variant={"ghost"}
            >
              <EllipsisIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align={"end"}>
            {text && (
              <DropdownMenuItem onSelect={props.onEdit}>
                <PencilIcon />
                Edit
              </DropdownMenuItem>
            )}
            <DropdownMenuItem variant={"destructive"} onSelect={props.onDelete}>
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}
