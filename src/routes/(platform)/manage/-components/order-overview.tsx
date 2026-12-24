import { Link, useNavigate } from "@tanstack/react-router";
import { MessageCircleIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import { RichViewer } from "#/components/ui/custom/rich";
import { Detail, Details } from "#/components/ui/details";
import useBackend from "#/hooks/use-backend";
import { Order } from "#/lib/client/orders";
import { formatDate, formatDateTime, formatPrice } from "#/lib/utils";
import OrderNextStep from "#/routes/(platform)/manage/-components/order-next-step";

export default function OrderOverview({
  order,
  side,
  onOpenTab,
}: {
  order: Order;
  side: "buyer" | "seller";
  onOpenTab: (tab: string) => void;
}) {
  const backend = useBackend();
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);

  // An order made from a proposal has no service, so the organization comes from the order itself.
  const organization = order.organization ?? order.service?.organization;
  const buyer = order.user && [order.user.firstName, order.user.lastName].filter(Boolean).join(" ");
  const canMessage = side === "buyer" ? !!organization : !!order.userId && !!organization;

  const handleMessage = async () => {
    if (!organization) return;
    setOpening(true);
    try {
      if (side === "buyer") {
        const room = await backend.messages.createOrganizationRoom(organization.id);
        navigate({ to: "/messages/$id", params: { id: room.id } });
      } else if (order.userId) {
        const room = await backend.messages.createRoom(order.userId, organization.id);
        navigate({
          to: "/messages/$id",
          params: { id: room.id },
          search: { context: "organization", act: "organization" },
        });
      }
    } catch (error) {
      console.error("Failed to open the conversation.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't open the conversation.");
      setOpening(false);
    }
  };

  return (
    <>
      <OrderNextStep order={order} side={side} onOpenTab={onOpenTab} />
      <div className={"grid border-b lg:grid-cols-[minmax(0,1fr)_22rem] lg:divide-x"}>
        <div className={"flex min-w-0 flex-col divide-y max-lg:order-last max-lg:border-t"}>
          <section className={"px-4 py-6 sm:px-6"}>
            <h2 className={"mb-3 font-semibold"}>Description</h2>
            {order.description ? (
              <RichViewer content={order.description} />
            ) : (
              <p className={"text-sm text-muted-foreground"}>No description.</p>
            )}
          </section>
          <section className={"px-4 py-6 sm:px-6"}>
            <h2 className={"mb-3 font-semibold"}>{side === "buyer" ? "Your Instructions" : "Buyer's Instructions"}</h2>
            {order.instructions ? (
              <RichViewer content={order.instructions} />
            ) : (
              <p className={"text-sm text-muted-foreground"}>No instructions.</p>
            )}
          </section>
        </div>
        <section className={"min-w-0 px-4 py-6 sm:px-6"}>
          <h2 className={"mb-3 font-semibold"}>Details</h2>
          <Details>
            <Detail label={side === "buyer" ? "Seller" : "Buyer"}>
              {side === "buyer" && organization && (
                <Link className={"hover:underline"} to="/organizations/$id" params={{ id: organization.id }}>
                  {organization.name}
                </Link>
              )}
              {side === "seller" && order.user && (
                <Link className={"hover:underline"} to="/users/$id" params={{ id: order.user.id }}>
                  {buyer}
                </Link>
              )}
              {(side === "buyer" ? !organization : !order.user) && "Not available"}
            </Detail>
            {order.service && (
              <Detail label={"Service"}>
                <Link className={"hover:underline"} to="/services/$id" params={{ id: order.service.id }}>
                  {order.service.name}
                </Link>
              </Detail>
            )}
            {order.plan && <Detail label={"Plan"}>{order.plan.name}</Detail>}
            {order.plan?.priceData && (
              <Detail className={"tabular-nums"} label={"Plan Price"}>
                {formatPrice(order.plan.priceData)}
              </Detail>
            )}
            {order.dueAt && <Detail label={"Due"}>{formatDate(order.dueAt)}</Detail>}
            <Detail label={"Placed"}>{formatDateTime(order.createdAt)}</Detail>
            <Detail label={"Order ID"}>
              <span className={"font-mono text-xs"}>{order.id}</span>
            </Detail>
          </Details>
          {canMessage && (
            <Button className={"mt-5 w-full"} disabled={opening} variant={"outline"} onClick={handleMessage}>
              <MessageCircleIcon />
              {side === "buyer" ? "Message Seller" : "Message Buyer"}
            </Button>
          )}
        </section>
      </div>
    </>
  );
}
