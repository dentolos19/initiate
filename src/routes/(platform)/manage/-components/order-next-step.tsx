import { useCallback } from "react";

import PathLink from "#/components/path-link";
import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import type { Order } from "#/lib/client/orders";
import { getOrderStep } from "#/lib/order-steps";

/** The one thing to do next on an order. It stays quiet when the invoices can't load, since it could be wrong. */
export default function OrderNextStep({
  order,
  side,
  onOpenTab,
}: {
  order: Order;
  side: "buyer" | "seller";
  onOpenTab: (tab: string) => void;
}) {
  const backend = useBackend();
  // Changing an order can open or void its invoices, so a new status loads them again.
  const load = useCallback(
    async () => ({ invoices: await backend.orders.getOrderInvoices(order.id), status: order.status }),
    [backend.orders, order.id, order.status],
  );
  const { data, loading } = useRequest(load);

  if (order.status === "cancelled") return null;
  if (loading) {
    return (
      <div className={"flex min-h-19 flex-col justify-center gap-2 border-b px-4 sm:px-6"} aria-hidden={"true"}>
        <Skeleton className={"h-4 w-56 max-w-full"} />
        <Skeleton className={"h-4 w-40"} />
      </div>
    );
  }

  const step = data && getOrderStep(side, { serviceId: order.serviceId, status: data.status }, data.invoices);
  if (!step) return null;
  const { action } = step;

  return (
    <section
      aria-label={"Next Step"}
      className={
        "flex min-h-19 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b bg-accent/40 px-4 py-4 sm:px-6"
      }
    >
      <div className={"min-w-0"}>
        <h2 className={"font-semibold text-pretty"}>{step.title}</h2>
        <p className={"mt-0.5 text-sm text-pretty text-muted-foreground"}>{step.text}</p>
      </div>
      {action &&
        ("url" in action ? (
          <Button asChild className={"max-sm:w-full"}>
            <PathLink href={action.url}>{action.label}</PathLink>
          </Button>
        ) : (
          <Button className={"max-sm:w-full"} variant={"outline"} onClick={() => onOpenTab(action.tab)}>
            {action.label}
          </Button>
        ))}
    </section>
  );
}
