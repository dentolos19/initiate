import { createFileRoute } from "@tanstack/react-router";
import { CheckIcon, CircleXIcon, SendIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import LoadingSpinner from "#/components/loading-spinner";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/lib/backend/client";
import { Order } from "#/lib/backend/connectors/orders";
import { useParams } from "#/lib/navigation";
import { usePrompt } from "#/lib/providers/prompt";
import orderStatus from "#/lib/store/order-status";
import { getLabel, notifyLoading } from "#/lib/utils";
import InvoicesTab from "#/routes/_platform/manage/organization/orders/$id/-components/invoices-tab";
import MilestonesTab from "#/routes/_platform/manage/organization/orders/$id/-components/milestones-tab";
import OverviewTab from "#/routes/_platform/manage/organization/orders/$id/-components/overview-tab";

export const Route = createFileRoute("/_platform/manage/organization/orders/$id/")({ component: Page });

function Page() {
  const backend = useBackend();
  const params = useParams();
  const { confirm } = usePrompt();

  const id = params.id as string;

  const [loading, setLoading] = useState<boolean>(true);
  const [order, setOrder] = useState<Order>();
  const [loadedFor, setLoadedFor] = useState<{ id: string; backend: typeof backend.orders }>();
  const [revision, setRevision] = useState(0);

  const handlePropose = async () => {
    if (!(await confirm("The buyer can then confirm or reject the order.", "Propose Order?"))) return;
    notifyLoading(
      "Sending order to buyer…",
      backend.orders
        .proposeOrder(id)
        .then((order) => {
          setOrder((current) => (current?.id === order.id ? order : current));
          toast.success("Order sent to buyer!");
        })
        .catch((error: Error) => {
          console.error(error);
          toast.error(error.message);
        }),
    );
  };

  const handleAccept = async () => {
    if (!(await confirm("The buyer is told that you accepted.", "Accept Order?"))) return;
    notifyLoading(
      "Accepting order…",
      backend.orders
        .confirmOrder(id)
        .then((order) => {
          setOrder((current) => (current?.id === order.id ? order : current));
          toast.success("Order accepted successfully.");
        })
        .catch((error: Error) => {
          console.error(error);
          toast.error(error.message);
        }),
    );
  };

  const handleCancel = async () => {
    if (!(await confirm("The order cannot be reopened.", "Cancel Order?", "Cancel Order"))) return;
    notifyLoading(
      "Cancelling order…",
      backend.orders
        .cancelOrder(id)
        .then((order) => {
          setOrder((current) => (current?.id === order.id ? order : current));
          toast.success("Order rejected successfully.");
        })
        .catch((error: Error) => {
          console.error(error);
          toast.error(error.message);
        }),
    );
  };

  const handleComplete = async () => {
    if (!(await confirm("The buyer is told that the work is done.", "Complete Order?"))) return;
    await backend.orders
      .completeOrder(id)
      .then((order) => {
        setOrder((current) => (current?.id === order.id ? order : current));
        toast.success("Order completed successfully.");
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message);
      });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setOrder(undefined);
    backend.orders
      .getOrder(id)
      .then((order) => {
        if (active) setOrder(order);
      })
      .catch((error: Error) => {
        if (!active) return;
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        if (!active) return;
        setLoadedFor({ id, backend: backend.orders });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, backend.orders, revision]);

  if (loading || loadedFor?.id !== id || loadedFor.backend !== backend.orders) {
    return (
      <div className={"my-20"}>
        <LoadingSpinner />
      </div>
    );
  }

  if (!order) {
    return (
      <div className={"my-20"}>
        <p>Order not found</p>
      </div>
    );
  }

  return (
    <div className={"flex h-full flex-col"}>
      <div className={"border-b"}>
        <div className={"flex flex-col gap-4 p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-0"}>
          <div className={"flex items-center gap-3"}>
            <div className={"flex flex-col"}>
              <h1
                className={
                  "mb-1 flex flex-col items-start gap-2 text-lg font-semibold text-foreground sm:flex-row sm:items-center sm:text-xl"
                }
              >
                <span className={"break-words"}>{order.service?.name || order.name}</span>
                <Badge variant={"outline"} className={"w-fit"}>
                  {getLabel(orderStatus, order.status, "Unknown")}
                </Badge>
              </h1>
              <p className={"text-sm text-muted-foreground"}>Order #{order.id}</p>
            </div>
          </div>
          <div className={"flex flex-wrap items-center gap-2"}>
            {order.status === "draft" && (
              <>
                <Button variant={"default"} size={"sm"} className={"flex-1 sm:flex-none"} onClick={handlePropose}>
                  <SendIcon className={"h-4 w-4"} />
                  <span className={"hidden sm:inline"}>Propose Order</span>
                  <span className={"sm:hidden"}>Propose</span>
                </Button>
                <Button variant={"destructive"} size={"sm"} className={"flex-1 sm:flex-none"} onClick={handleCancel}>
                  <XIcon className={"h-4 w-4"} />
                  <span className={"hidden sm:inline"}>Cancel Order</span>
                  <span className={"sm:hidden"}>Cancel</span>
                </Button>
              </>
            )}
            {order.status === "pending" && (
              <>
                <Button variant={"default"} size={"sm"} className={"flex-1 sm:flex-none"} onClick={handleAccept}>
                  <CheckIcon className={"h-4 w-4"} />
                  <span className={"hidden sm:inline"}>Accept Order</span>
                  <span className={"sm:hidden"}>Accept</span>
                </Button>
                <Button variant={"destructive"} size={"sm"} className={"flex-1 sm:flex-none"} onClick={handleCancel}>
                  <CircleXIcon className={"h-4 w-4"} />
                  <span className={"hidden sm:inline"}>Cancel Order</span>
                  <span className={"sm:hidden"}>Cancel</span>
                </Button>
              </>
            )}
            {order.status === "confirmed" && (
              <>
                <Button variant={"default"} size={"sm"} className={"flex-1 sm:flex-none"} onClick={handleComplete}>
                  <CheckIcon className={"h-4 w-4"} />
                  <span className={"hidden sm:inline"}>Complete Order</span>
                  <span className={"sm:hidden"}>Complete</span>
                </Button>
                <Button variant={"destructive"} size={"sm"} className={"flex-1 sm:flex-none"} onClick={handleCancel}>
                  <CircleXIcon className={"h-4 w-4"} />
                  <span className={"hidden sm:inline"}>Cancel Order</span>
                  <span className={"sm:hidden"}>Cancel</span>
                </Button>
              </>
            )}
            {order.status === "rejected" && (
              <>
                <Button variant={"default"} size={"sm"} className={"flex-1 sm:flex-none"} onClick={handlePropose}>
                  <SendIcon className={"h-4 w-4"} />
                  <span className={"hidden sm:inline"}>Repropose Order</span>
                  <span className={"sm:hidden"}>Repropose</span>
                </Button>
                <Button variant={"destructive"} size={"sm"} className={"flex-1 sm:flex-none"} onClick={handleCancel}>
                  <XIcon className={"h-4 w-4"} />
                  <span className={"hidden sm:inline"}>Cancel Order</span>
                  <span className={"sm:hidden"}>Cancel</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className={"flex-1 bg-background"}>
        <Tabs defaultValue={"overview"}>
          <TabsList className={"w-full border-b bg-transparent"}>
            <TabsTrigger value={"overview"}>Overview</TabsTrigger>
            <TabsTrigger value={"milestones"}>Milestones</TabsTrigger>
            <TabsTrigger value={"invoices"}>Invoices</TabsTrigger>
          </TabsList>
          <TabsContent value={"overview"}>
            <OverviewTab order={order} onOrderUpdate={() => setRevision((value) => value + 1)} />
          </TabsContent>
          <TabsContent value={"milestones"}>
            <MilestonesTab order={order} />
          </TabsContent>
          <TabsContent value={"invoices"}>
            <InvoicesTab order={order} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
