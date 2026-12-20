import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react";

import { Button } from "#/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "#/components/ui/dialog";
import { Notification } from "#/lib/backend/connectors/notifications";
import { sanitizeHtml } from "#/lib/sanitize";
import { formatDateTime } from "#/lib/utils";

interface NotificationDialogProps {
  notification: Notification | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  tab: string;
  archiving: string | null;
  unarchiving: string | null;
  onArchive: (notificationId: string) => void;
  onUnarchive: (notificationId: string) => void;
}

export default function NotificationDialog({
  notification,
  isOpen,
  onOpenChange,
  tab,
  archiving,
  unarchiving,
  onArchive,
  onUnarchive,
}: NotificationDialogProps) {
  if (!notification) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className={"max-h-[80vh] max-w-4xl overflow-y-auto"}>
        <DialogHeader>
          <div className={"flex items-center gap-2"}>
            <DialogTitle className={"text-2xl"}>{notification.title}</DialogTitle>
            {tab === "inbox" && (
              <Button
                size={"sm"}
                variant={"outline"}
                disabled={archiving === notification.id}
                onClick={() => onArchive(notification.id)}
              >
                <ArchiveIcon className={"mr-2 size-4"} />
                {archiving === notification.id ? "Archiving…" : "Archive"}
              </Button>
            )}
            {tab === "archived" && (
              <Button
                size={"sm"}
                variant={"outline"}
                disabled={unarchiving === notification.id}
                onClick={() => onUnarchive(notification.id)}
              >
                <ArchiveRestoreIcon className={"mr-2 size-4"} />
                {unarchiving === notification.id ? "Unarchiving…" : "Unarchive"}
              </Button>
            )}
          </div>
          <DialogDescription>{notification.description}</DialogDescription>
          <p className={"text-xs text-muted-foreground"}>{formatDateTime(notification.createdAt)}</p>
        </DialogHeader>

        <div
          className={"prose max-w-none dark:prose-invert"}
          // nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml -- sanitizeHtml strips scripts, handlers, and unsafe URLs.
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(notification.content || "") }}
        />
      </DialogContent>
    </Dialog>
  );
}
