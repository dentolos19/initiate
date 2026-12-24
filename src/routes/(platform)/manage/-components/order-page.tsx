import {} from "@tanstack/react-router";
import { CheckIcon, SendIcon } from "lucide-react";
import { type ReactNode, useCallback, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import PathLink from "#/components/path-link";
import { usePrompt } from "#/components/providers/prompt";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import StatusBadge from "#/components/ui/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { useStateUrl } from "#/hooks/use-state-url";
import type { Order } from "#/lib/client/orders";
import { formatDate, getOrderTitle } from "#/lib/utils";
import OrderOverview from "#/routes/(platform)/manage/-components/order-overview";

type Side = "buyer" | "seller";
type Action = "accept" | "cancel" | "complete" | "confirm" | "propose" | "reject";

const actions: Record<Side, Partial<Record<string, Action[]>>> = {
  buyer: {
    confirmed: ["cancel"],
    pending: ["cancel"],
    proposed: ["reject", "confirm"],
  },
  seller: {
    confirmed: ["cancel", "complete"],
    draft: ["cancel", "propose"],
    pending: ["cancel", "accept"],
    rejected: ["cancel", "propose"],
  },
};

const copy: Record<Action, { destructive?: boolean; done: string; label: string; message: string }> = {
  accept: { done: "Order accepted.", label: "Accept Order", message: "The buyer is told that you accepted." },
  cancel: {
    destructive: true,
    done: "Order cancelled.",
    label: "Cancel Order",
    message: "The order can't be reopened, and its unpaid invoices are voided.",
  },
  complete: {
    done: "Order completed.",
    label: "Complete Order",
    message: "The buyer is told that the work is done.",
  },
  confirm: { done: "Order confirmed.", label: "Confirm Order", message: "The seller can then start the work." },
  propose: {
    done: "Order sent to the buyer.",
    label: "Send to Buyer",
    message: "The buyer can then confirm or reject the order.",
  },
  reject: {
    destructive: true,
    done: "Order rejected.",
    label: "Reject Order",
    message: "The seller sees that you rejected it.",
  },
};

/** One order, for the person who placed it or for the organization that fulfills it. */
export default function OrderPage({
  id,
  side,
  children,
}: {
  id: string;
  side: Side;
  children: (order: Order) => { invoices: ReactNode; milestones: ReactNode };
}) {
  const backend = useBackend();
  const { confirm } = usePrompt();
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useStateUrl("tab", "overview");

  const load = useCallback(() => backend.orders.getOrder(id), [backend.orders, id]);
  const { data: order, loading, setData } = useRequest(load);

  const requests: Record<Action, (id: string) => Promise<Order>> = {
    accept: backend.orders.confirmOrder,
    cancel: backend.orders.cancelOrder,
    complete: backend.orders.completeOrder,
    confirm: backend.orders.confirmOrder,
    propose: backend.orders.proposeOrder,
    reject: backend.orders.rejectOrder,
  };

  const handleAction = async (action: Action) => {
    const text = copy[action];
    if (!(await confirm(text.message, `${text.label}?`, text.destructive ? text.label : undefined))) return;
    setBusy(true);
    try {
      const updated = await requests[action](id);
      setData((current) => (current.id === updated.id ? updated : current));
      toast.success(text.done);
    } catch (error) {
      console.error("Failed to change the order.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't change the order.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;

  if (!order) {
    return (
      <Empty description={"It may belong to another account, or the link may be wrong."} page title={"Order not found"}>
        <Button asChild>
          <PathLink href={side === "seller" ? "/manage/organization/orders" : "/manage/orders"}>All Orders</PathLink>
        </Button>
      </Empty>
    );
  }

  const tabs = children(order);

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <div className={"flex flex-wrap items-center gap-x-3 gap-y-1"}>
            <PageTitle className={"wrap-anywhere"}>{getOrderTitle(order)}</PageTitle>
            <StatusBadge kind={"order"} status={order.status} />
          </div>
          <PageDescription>Placed on {formatDate(order.createdAt)}</PageDescription>
        </PageHeading>
        {!!actions[side][order.status]?.length && (
          <div className={"flex flex-wrap gap-2"}>
            {actions[side][order.status]?.map((action) => (
              <Button
                key={action}
                className={copy[action].destructive ? "text-destructive" : undefined}
                disabled={busy}
                variant={copy[action].destructive ? "outline" : "default"}
                onClick={() => handleAction(action)}
              >
                {action === "propose" && <SendIcon />}
                {(action === "accept" || action === "complete" || action === "confirm") && <CheckIcon />}
                {copy[action].label}
              </Button>
            ))}
          </div>
        )}
      </PageHeader>

      <Tabs className={"gap-0"} value={tab} onValueChange={setTab}>
        <TabsList variant={"line"}>
          <TabsTrigger value={"overview"}>Overview</TabsTrigger>
          <TabsTrigger value={"milestones"}>Milestones</TabsTrigger>
          <TabsTrigger value={"invoices"}>Invoices</TabsTrigger>
        </TabsList>
        <TabsContent value={"overview"}>
          <OrderOverview order={order} side={side} onOpenTab={setTab} />
        </TabsContent>
        <TabsContent value={"milestones"}>{tabs.milestones}</TabsContent>
        <TabsContent value={"invoices"}>{tabs.invoices}</TabsContent>
      </Tabs>
    </PageShell>
  );
}
