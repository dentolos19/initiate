import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react";

import { Button } from "#/components/ui/button";
import { RichViewer } from "#/components/ui/custom/rich";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { Notification } from "#/lib/backend/connectors/notifications";
import { formatDateTime } from "#/lib/utils";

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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
