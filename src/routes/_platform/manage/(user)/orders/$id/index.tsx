import { createFileRoute } from "@tanstack/react-router";

import InvoicesTab from "#/routes/_platform/manage/(user)/orders/$id/-components/invoices-tab";
import MilestonesTab from "#/routes/_platform/manage/(user)/orders/$id/-components/milestones-tab";
import OrderPage from "#/routes/_platform/manage/-components/order-page";

export const Route = createFileRoute("/_platform/manage/(user)/orders/$id/")({ component: Page });

function Page() {
  return (
    <OrderPage side={"buyer"}>
      {(order) => ({
        invoices: <InvoicesTab orderId={order.id} />,
        milestones: <MilestonesTab orderId={order.id} />,
      })}
    </OrderPage>
  );
}
