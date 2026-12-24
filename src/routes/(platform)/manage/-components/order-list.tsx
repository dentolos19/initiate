import { Link, useNavigate } from "@tanstack/react-router";
import { MessageCircleIcon } from "lucide-react";
import { useCallback } from "react";
import { toast } from "sonner";

import PathLink from "#/components/path-link";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Metric, Metrics } from "#/components/ui/metrics";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import StatusBadge from "#/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableMessage,
  TableRow,
  TableSkeleton,
} from "#/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { useStateUrl } from "#/hooks/use-state-url";
import { Order } from "#/lib/client/orders";
import { OrderStatus } from "#/lib/client/schema";
import { formatDate, getOrderTitle } from "#/lib/utils";

const filters = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Completed", value: "completed" },
];

const copy = {
  buyer: {
    description: "Services you ordered, and where each one stands.",
    empty: "Order a service and follow it here.",
    path: "/manage/orders",
    peer: "Seller",
    title: "Orders",
  },
  seller: {
    description: "What buyers ordered from your organization.",
    empty: "When a buyer orders one of your services, it appears here.",
    path: "/manage/organization/orders",
    peer: "Buyer",
    title: "Organization Orders",
  },
};

/** Lists orders for the person who placed them, or for the organization that fulfills them. */
export default function OrderList({ side }: { side: "buyer" | "seller" }) {
  const backend = useBackend();
  const navigate = useNavigate();
  const { organization } = useSession();
  const [filter, setFilter] = useStateUrl("filter", "all");
  const text = copy[side];
  const organizationId = organization?.id;

  const load = useCallback(() => {
    const status = filter === "all" ? undefined : (filter as OrderStatus);
    // The organization decides whose orders the API returns, so a switch loads them again.
    return side === "seller"
      ? backend.organization.getOrganizationOrders(organizationId ?? "current", status)
      : backend.user.getUserOrders("current", status);
  }, [backend, filter, organizationId, side]);
  const orders = useRequest(load);

  const loadStatistics = useCallback(
    () =>
      side === "seller"
        ? backend.organization.getOrganizationOrderStatistics(organizationId ?? "current")
        : backend.user.getUserOrderStatistics("current"),
    [backend, organizationId, side],
  );
  const statistics = useRequest(loadStatistics);

  const handleContact = async (order: Order) => {
    try {
      if (side === "seller") {
        if (!order.userId || !organizationId) return;
        const room = await backend.messages.createRoom(order.userId, organizationId);
        navigate({
          to: "/messages/$id",
          params: { id: room.id },
          search: { context: "organization", act: "organization" },
        });
        return;
      }
      if (!order.organization) return;
      const room = await backend.messages.createOrganizationRoom(order.organization.id);
      navigate({ to: "/messages/$id", params: { id: room.id } });
    } catch (error) {
      console.error("Failed to open the conversation.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't open the conversation.");
    }
  };

  const getPeer = (order: Order) => {
    if (side === "buyer") {
      return order.organization && { name: order.organization.name, url: `/organizations/${order.organization.id}` };
    }
    return (
      order.user && {
        name: [order.user.firstName, order.user.lastName].filter(Boolean).join(" "),
        url: `/users/${order.user.id}`,
      }
    );
  };

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>{text.title}</PageTitle>
          <PageDescription>{text.description}</PageDescription>
        </PageHeading>
      </PageHeader>

      {!statistics.failed && (
        <Metrics aria-busy={statistics.loading}>
          <Metric label={"All Orders"} value={statistics.data?.totalOrders ?? "–"} />
          <Metric label={"To Confirm"} value={statistics.data?.pendingConfirmation ?? "–"} />
          <Metric label={"In Progress"} value={statistics.data?.pendingCompletion ?? "–"} />
          <Metric label={"Completed"} value={statistics.data?.completedOrders ?? "–"} />
        </Metrics>
      )}

      <Tabs className={"gap-0"} value={filter} onValueChange={setFilter}>
        <TabsList aria-label={"Filter Orders"} variant={"line"}>
          {filters.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={filter}>
          <Table className={"border-b"} stacked>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>{text.peer}</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Placed</TableHead>
                <TableHead>
                  <span className={"sr-only"}>Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.loading && <TableSkeleton columns={5} />}
              {orders.failed && (
                <TableMessage columns={5}>
                  <Empty title={"We couldn't load the orders."}>
                    <Button variant={"outline"} onClick={orders.reload}>
                      Try Again
                    </Button>
                  </Empty>
                </TableMessage>
              )}
              {orders.data?.length === 0 && (
                <TableMessage columns={5}>
                  {filter === "all" ? (
                    <Empty description={text.empty} title={"No Orders Yet"}>
                      {side === "buyer" && (
                        <Button asChild>
                          <Link to="/market">Browse Services</Link>
                        </Button>
                      )}
                    </Empty>
                  ) : (
                    <Empty title={`No ${filter} orders`}>
                      <Button variant={"outline"} onClick={() => setFilter("all")}>
                        Show All Orders
                      </Button>
                    </Empty>
                  )}
                </TableMessage>
              )}
              {orders.data?.map((order) => {
                const peer = getPeer(order);
                const orderTitle = getOrderTitle(order);
                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <PathLink className={"font-medium hover:underline"} href={`${text.path}/${order.id}`}>
                        {orderTitle}
                      </PathLink>
                      {order.plan && <p className={"text-muted-foreground"}>{order.plan.name}</p>}
                    </TableCell>
                    <TableCell data-label={text.peer}>
                      {peer ? (
                        <PathLink className={"hover:underline"} href={peer.url}>
                          {peer.name}
                        </PathLink>
                      ) : (
                        "Not available"
                      )}
                    </TableCell>
                    <TableCell data-label={"Status"}>
                      <StatusBadge kind={"order"} status={order.status} />
                    </TableCell>
                    <TableCell className={"md:text-muted-foreground"} data-label={"Placed"}>
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className={"flex gap-2 max-md:mt-2 md:justify-end"}>
                        <Button asChild size={"sm"} variant={"outline"}>
                          <PathLink aria-label={`View Order: ${orderTitle}`} href={`${text.path}/${order.id}`}>
                            View Order
                          </PathLink>
                        </Button>
                        <Button size={"sm"} variant={"ghost"} onClick={() => handleContact(order)}>
                          <MessageCircleIcon />
                          Message
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
