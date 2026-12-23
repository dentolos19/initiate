import { createFileRoute } from "@tanstack/react-router";
import {
  MessageCircleIcon,
  PackageCheckIcon,
  PackageIcon,
  PackageOpenIcon,
  PackageSearchIcon,
  ShoppingBagIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import LoadingSpinner from "#/components/loading-spinner";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/lib/backend/client";
import { Order } from "#/lib/backend/connectors/orders";
import { OrderStatus } from "#/lib/backend/schema";
import Link, { useRouter, useSearchParams } from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";
import orderStatus from "#/lib/store/order-status";
import serviceTypes from "#/lib/store/service-types";
import { formatDateTime, getLabel } from "#/lib/utils";

export const Route = createFileRoute("/_platform/manage/organization/orders/")({ component: Page });

function Page() {
  const backend = useBackend();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { organization } = useSession();

  const filter = (searchParams.get("filter") as OrderStatus | "all") || "all";

  const [loading, setLoading] = useState<boolean>(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [statistics, setStatistics] = useState({
    totalOrders: 0,
    pendingConfirmation: 0,
    pendingCompletion: 0,
    completedOrders: 0,
  });

  function setFilter(value: OrderStatus | "all") {
    if (value === filter) return;
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      params.delete("filter");
    } else {
      params.set("filter", value);
    }
    router.push(`/manage/organization/orders?${params.toString()}`);
  }

  const loadOrders = () => {
    if (!organization) return;

    setLoading(true);
    setOrders([]);

    Promise.all([
      backend.organization.getOrganizationOrders("current", filter === "all" ? undefined : filter),
      backend.organization.getOrganizationOrderStatistics("current"),
    ])
      .then(([orders, stats]) => {
        setOrders(orders);
        setStatistics(stats);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  async function handleContact(userId: string) {
    if (!organization) return;
    await backend.messages
      .createRoom(userId, organization.id)
      .then((room) => {
        router.push(`/messages/${room.id}?context=organization&act=organization`);
      })
      .catch((error) => {
        console.error(error);
        toast.error(error.message);
      });
  }

  useEffect(loadOrders, [organization, filter, backend.organization]);

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Organization Orders</PageTitle>
          <PageDescription>Orders that customers placed with your organization.</PageDescription>
        </PageHeading>
      </PageHeader>
      {/* Statistics */}
      <div className={"border-b"}>
        <div className={"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4"}>
          <div className={"flex items-center justify-between border-r p-6 last:border-r-0"}>
            <div>
              <h2 className={"text-sm font-medium text-muted-foreground"}>Total Orders</h2>
              <p className={"mt-1 text-2xl font-semibold tabular-nums"}>{statistics.totalOrders}</p>
            </div>
            <PackageIcon className={"h-8 w-8 text-muted-foreground"} />
          </div>
          <div className={"flex items-center justify-between border-r p-6 last:border-r-0"}>
            <div>
              <h2 className={"text-sm font-medium text-muted-foreground"}>Pending Confirmation</h2>
              <p className={"mt-1 text-2xl font-semibold tabular-nums"}>{statistics.pendingConfirmation}</p>
            </div>
            <PackageSearchIcon className={"h-8 w-8 text-muted-foreground"} />
          </div>
          <div className={"flex items-center justify-between border-r p-6 last:border-r-0"}>
            <div>
              <h2 className={"text-sm font-medium text-muted-foreground"}>Pending Completion</h2>
              <p className={"mt-1 text-2xl font-semibold tabular-nums"}>{statistics.pendingCompletion}</p>
            </div>
            <PackageOpenIcon className={"h-8 w-8 text-muted-foreground"} />
          </div>
          <div className={"flex items-center justify-between p-6"}>
            <div>
              <h2 className={"text-sm font-medium text-muted-foreground"}>Completed Orders</h2>
              <p className={"mt-1 text-2xl font-semibold tabular-nums"}>{statistics.completedOrders}</p>
            </div>
            <PackageCheckIcon className={"h-8 w-8 text-muted-foreground"} />
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className={"border-b"}>
        <Tabs value={filter} onValueChange={(value) => setFilter(value as OrderStatus | "all")}>
          <TabsList className={"w-full rounded-none bg-transparent"}>
            <TabsTrigger value={"all"} className={"rounded-md"}>
              All
            </TabsTrigger>
            <TabsTrigger value={"draft"} className={"rounded-md"}>
              Draft
            </TabsTrigger>
            <TabsTrigger value={"pending"} className={"rounded-md"}>
              Pending
            </TabsTrigger>
            <TabsTrigger value={"confirmed"} className={"rounded-md"}>
              Confirmed
            </TabsTrigger>
            <TabsTrigger value={"completed"} className={"rounded-md"}>
              Completed
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Orders */}
      <div className={"flex-1 overflow-auto bg-background"}>
        <Table>
          <TableHeader className={"sticky top-0 bg-background"}>
            <TableRow>
              <TableHead className={"font-semibold"}>Service</TableHead>
              <TableHead className={"font-semibold"}>Type</TableHead>
              <TableHead className={"font-semibold"}>Status</TableHead>
              <TableHead className={"font-semibold"}>Order Date</TableHead>
              <TableHead className={"font-semibold"}>Buyer</TableHead>
              <TableHead className={"font-semibold"}>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {/* While Loading */}
            {loading && (
              <TableRow>
                <TableCell colSpan={7} className={"py-12 text-center text-muted-foreground"}>
                  <LoadingSpinner />
                </TableCell>
              </TableRow>
            )}

            {/* No Items */}
            {!loading && orders.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className={"py-12 text-center text-muted-foreground"}>
                  <div className={"flex flex-col items-center gap-2"}>
                    <PackageIcon className={"h-12 w-12 text-muted-foreground/50"} />
                    <p className={"font-medium"}>No Orders Found</p>
                    <p className={"text-sm"}>No orders have been placed for your services yet.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}

            {orders.map((order) => (
              <TableRow key={order.id} className={"hover:bg-muted/50"}>
                <TableCell>
                  <Link className={"mb-1 font-medium hover:underline"} href={`/services/${order.service?.id}`}>
                    {order.service?.name || order.name}
                  </Link>
                  <p className={"font-mono text-xs text-muted-foreground"}>{order.id}</p>
                </TableCell>
                <TableCell>
                  <Badge variant={"outline"}>{getLabel(serviceTypes, order.service?.type, "Custom")}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={"secondary"}>{getLabel(orderStatus, order.status, "Unknown")}</Badge>
                </TableCell>
                <TableCell className={"text-muted-foreground"}>{formatDateTime(order.createdAt)}</TableCell>
                <TableCell>
                  <Link className={"hover:underline"} href={`/users/${order.user?.id}`}>
                    {`${order.user?.firstName} ${order.user?.lastName}`}
                  </Link>
                </TableCell>
                <TableCell>
                  <div className={"flex items-center gap-2"}>
                    <Button variant={"default"} size={"sm"} asChild>
                      <Link href={`/manage/organization/orders/${order.id}`}>
                        <ShoppingBagIcon className={"h-4 w-4"} />
                        <span>View Details</span>
                      </Link>
                    </Button>
                    <Button variant={"outline"} size={"sm"} onClick={() => handleContact(order.userId!)}>
                      <MessageCircleIcon className={"h-4 w-4"} />
                      <span>Contact Buyer</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </PageShell>
  );
}
