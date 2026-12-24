import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react";

import PathLink from "#/components/path-link";
import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { RichViewer } from "#/components/ui/rich-viewer";
import type { Notification } from "#/lib/client/notifications";
import { formatDateTime } from "#/lib/utils";

/** Names the page a notification is about. Anything outside the app gets no link. */
function getAction(url?: string | null) {
  if (url?.startsWith("/manage/invoices/")) return { label: "View Invoice", url };
  if (url?.startsWith("/manage/")) return { label: "View Order", url };
}

export default function NotificationDialog({
  archived,
  busy,
  notification,
  open,
  onMove,
  onOpenChange,
}: {
  archived: boolean;
  busy: boolean;
  notification?: Notification;
  open: boolean;
  onMove: (notification: Notification) => void;
  onOpenChange: (open: boolean) => void;
}) {
  if (!notification) return null;

  const action = getAction(notification.url);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={"sm:max-w-2xl"}>
        <DialogHeader className={"pr-6"}>
          <DialogTitle className={"leading-snug wrap-anywhere"}>{notification.title}</DialogTitle>
          <DialogDescription>{formatDateTime(notification.createdAt)}</DialogDescription>
        </DialogHeader>
        <div className={"min-w-0 overflow-x-auto wrap-anywhere"}>
          <RichViewer content={notification.content || notification.description || ""} />
        </div>
        <DialogFooter>
          <Button disabled={busy} variant={"outline"} onClick={() => onMove(notification)}>
            {archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
            {archived ? "Move to Inbox" : "Archive"}
          </Button>
          {action && (
            <Button asChild>
              <PathLink href={action.url}>{action.label}</PathLink>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
