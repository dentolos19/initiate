import { createFileRoute } from "@tanstack/react-router";
import { ArchiveIcon, ArchiveRestoreIcon, BellIcon, InfoIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import LoadingSpinner from "#/components/loading-spinner";
import { Button } from "#/components/ui/button";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Tabs, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/lib/backend/client";
import { Notification } from "#/lib/backend/connectors/notifications";
import { useStateUrl } from "#/lib/hooks";
import { formatDateTime } from "#/lib/utils";
import NotificationDialog from "#/routes/_platform/manage/(user)/notifications/-components/notification-dialog";

export const Route = createFileRoute("/_platform/manage/(user)/notifications/")({ component: Page });

function Page() {
  const backend = useBackend();

  const [tab, setTab] = useStateUrl("tab", "inbox");

  const [loading, setLoading] = useState<boolean>(true);
  const [archiving, setArchiving] = useState<string | null>(null);
  const [unarchiving, setUnarchiving] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);

  useEffect(() => {
    setLoading(true);
    backend.notifications
      .getUserNotifications(tab)
      .then((notifications) => {
        setNotifications(notifications);
      })
      .catch((error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [tab, backend.notifications]);

  const handleArchiveNotification = (notificationId: string) => {
    setArchiving(notificationId);
    backend.notifications
      .archiveUserNotification(notificationId)
      .then(() => {
        // Remove notification from current list
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
        // Clear selected notification if it was the archived one
        if (selectedNotification?.id === notificationId) {
          setSelectedNotification(null);
          setIsDialogOpen(false);
        }
        toast.success("Notification archived successfully");
      })
      .catch((error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setArchiving(null);
      });
  };

  const handleUnarchiveNotification = (notificationId: string) => {
    setUnarchiving(notificationId);
    backend.notifications
      .unarchiveUserNotification(notificationId)
      .then(() => {
        // Remove notification from current list
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
        // Clear selected notification if it was the unarchived one
        if (selectedNotification?.id === notificationId) {
          setSelectedNotification(null);
          setIsDialogOpen(false);
        }
        toast.success("Notification unarchived successfully");
      })
      .catch((error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setUnarchiving(null);
      });
  };

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Notifications</PageTitle>
          <PageDescription>Updates about your orders, messages, and organization.</PageDescription>
        </PageHeading>
      </PageHeader>
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value);
          setSelectedNotification(null);
          setIsDialogOpen(false);
        }}
      >
        <TabsList className={"w-full rounded-none border-b bg-sidebar"}>
          <TabsTrigger value={"inbox"}>Inbox</TabsTrigger>
          <TabsTrigger value={"archived"}>Archived</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading && (
        <div className={"my-20"}>
          <LoadingSpinner />
        </div>
      )}

      {!loading && notifications.length === 0 && (
        <div className={"my-20 text-center text-muted-foreground"}>
          <BellIcon className={"mx-auto mb-4 size-12"} />
          <h2 className={"mb-2 text-lg font-medium"}>
            {tab === "archived" ? "No Archived Notifications" : "No Notifications Yet"}
          </h2>
          <p className={"text-sm"}>
            {tab === "archived"
              ? "Notifications you archive appear here."
              : "Updates about your orders and messages appear here."}
          </p>
        </div>
      )}

      {!loading && notifications.length > 0 && (
        <>
          <div className={"flex-1"}>
            {/* Notification List */}
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={"flex justify-between gap-2 border-b p-4 transition hover:bg-muted"}
              >
                <button
                  type="button"
                  className={"flex min-w-0 flex-1 cursor-pointer text-left"}
                  onClick={() => {
                    setSelectedNotification(notification);
                    setIsDialogOpen(true);
                  }}
                >
                  <div className={"flex-1"}>
                    <div className={"flex items-center gap-2 font-medium"}>
                      <InfoIcon className={"size-5"} />
                      <span>{notification.title}</span>
                    </div>
                    <p className={"text-sm text-muted-foreground"}>{notification.description}</p>
                    <p className={"text-xs text-muted-foreground"}>{formatDateTime(notification.createdAt)}</p>
                  </div>
                </button>

                <div className={"flex items-center gap-2"}>
                  {tab === "inbox" && (
                    <Button
                      aria-label="Archive"
                      size={"icon"}
                      variant={"ghost"}
                      disabled={archiving === notification.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleArchiveNotification(notification.id);
                      }}
                    >
                      <ArchiveIcon className={"size-4"} />
                    </Button>
                  )}
                  {tab === "archived" && (
                    <Button
                      aria-label="Move to Inbox"
                      size={"icon"}
                      variant={"ghost"}
                      disabled={unarchiving === notification.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUnarchiveNotification(notification.id);
                      }}
                    >
                      <ArchiveRestoreIcon className={"size-4"} />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <NotificationDialog
            notification={selectedNotification}
            isOpen={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            tab={tab}
            archiving={archiving}
            unarchiving={unarchiving}
            onArchive={handleArchiveNotification}
            onUnarchive={handleUnarchiveNotification}
          />
        </>
      )}
    </PageShell>
  );
}
