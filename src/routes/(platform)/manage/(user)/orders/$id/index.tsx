import { createFileRoute } from "@tanstack/react-router";

import { pageHead } from "#/lib/seo";
import InvoicesTab from "#/routes/(platform)/manage/(user)/orders/$id/-components/invoices-tab";
import MilestonesTab from "#/routes/(platform)/manage/(user)/orders/$id/-components/milestones-tab";
import OrderPage from "#/routes/(platform)/manage/-components/order-page";

export const Route = createFileRoute("/(platform)/manage/(user)/orders/$id/")({
  component: Page,
  head: () => pageHead("Order"),
});

function Page() {
  return (
    <OrderPage id={Route.useParams().id} side={"buyer"}>
      {(order) => ({
        invoices: <InvoicesTab orderId={order.id} />,
        milestones: <MilestonesTab orderId={order.id} />,
      })}
    </OrderPage>
  );
}
