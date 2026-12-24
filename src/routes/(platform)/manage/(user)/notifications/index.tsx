import { createFileRoute } from "@tanstack/react-router";
import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Skeleton } from "#/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { useStateUrl } from "#/hooks/use-state-url";
import type { Notification } from "#/lib/client/notifications";
import { pageHead } from "#/lib/seo";
import { formatDateTime } from "#/lib/utils";
import NotificationDialog from "#/routes/(platform)/manage/(user)/notifications/-components/notification-dialog";

export const Route = createFileRoute("/(platform)/manage/(user)/notifications/")({
  component: Page,
  head: () => pageHead("Notifications"),
});

function Page() {
  const backend = useBackend();
  const [tab, setTab] = useStateUrl("tab", "inbox");
  const [moving, setMoving] = useState<string>();
  const [selected, setSelected] = useState<Notification>();
  const [open, setOpen] = useState(false);
  const archived = tab === "archived";

  const load = useCallback(() => backend.notifications.getUserNotifications(tab), [backend.notifications, tab]);
  const notifications = useRequest(load);

  const handleMove = async (notification: Notification) => {
    setMoving(notification.id);
    try {
      if (archived) await backend.notifications.unarchiveUserNotification(notification.id);
      else await backend.notifications.archiveUserNotification(notification.id);
      notifications.setData((current) => current.filter((item) => item.id !== notification.id));
      setOpen(false);
      toast.success(archived ? "Moved to your inbox." : "Notification archived.");
    } catch (error) {
      console.error("Failed to move the notification.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't move the notification.");
    } finally {
      setMoving(undefined);
    }
  };

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Notifications</PageTitle>
          <PageDescription>Updates about your orders, messages, and organization.</PageDescription>
        </PageHeading>
      </PageHeader>

      <Tabs className={"gap-0"} value={tab} onValueChange={setTab}>
        <TabsList aria-label={"Notifications"} variant={"line"}>
          <TabsTrigger value={"inbox"}>Inbox</TabsTrigger>
          <TabsTrigger value={"archived"}>Archived</TabsTrigger>
        </TabsList>
        <TabsContent value={tab}>
          {notifications.loading && (
            <div className={"divide-y border-b"} aria-hidden={"true"}>
              {[0, 1, 2].map((row) => (
                <div key={row} className={"flex flex-col gap-2 px-4 py-4 sm:px-6"}>
                  <Skeleton className={"h-4 w-48"} />
                  <Skeleton className={"h-4 w-72 max-w-full"} />
                </div>
              ))}
            </div>
          )}
          {notifications.failed && (
            <Empty title={"We couldn't load your notifications."}>
              <Button variant={"outline"} onClick={notifications.reload}>
                Try Again
              </Button>
            </Empty>
          )}
          {notifications.data?.length === 0 && (
            <Empty
              description={
                archived
                  ? "Notifications you archive appear here."
                  : "Updates about your orders and messages appear here."
              }
              title={archived ? "Nothing Archived" : "No Notifications Yet"}
            />
          )}
          {!!notifications.data?.length && (
            <ul className={"divide-y border-b"}>
              {notifications.data.map((notification) => (
                <li
                  key={notification.id}
                  className={
                    "relative flex items-center gap-3 px-4 py-4 transition-colors focus-within:bg-muted/50 hover:bg-muted/50 sm:px-6"
                  }
                >
                  <div className={"min-w-0 flex-1"}>
                    <h2 className={"font-medium wrap-anywhere"}>
                      <button
                        className={
                          "cursor-pointer text-left outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
                        }
                        type={"button"}
                        onClick={() => {
                          setSelected(notification);
                          setOpen(true);
                        }}
                      >
                        {notification.title}
                      </button>
                    </h2>
                    <p className={"mt-0.5 line-clamp-2 text-sm wrap-anywhere text-muted-foreground"}>
                      {notification.description}
                    </p>
                    <p className={"mt-1 text-xs text-muted-foreground"}>{formatDateTime(notification.createdAt)}</p>
                  </div>
                  <Button
                    aria-label={archived ? `Move “${notification.title}” to Inbox` : `Archive “${notification.title}”`}
                    className={"relative shrink-0"}
                    disabled={moving === notification.id}
                    size={"icon"}
                    title={archived ? "Move to Inbox" : "Archive"}
                    variant={"ghost"}
                    onClick={() => handleMove(notification)}
                  >
                    {archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
      <NotificationDialog
        archived={archived}
        busy={!!moving}
        notification={selected}
        open={open}
        onMove={handleMove}
        onOpenChange={setOpen}
      />
    </PageShell>
  );
}
