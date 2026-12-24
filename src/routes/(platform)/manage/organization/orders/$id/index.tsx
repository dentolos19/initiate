import { createFileRoute } from "@tanstack/react-router";

import OrderPage from "#/routes/(platform)/manage/-components/order-page";
import InvoicesTab from "#/routes/(platform)/manage/organization/orders/$id/-components/invoices-tab";
import MilestonesTab from "#/routes/(platform)/manage/organization/orders/$id/-components/milestones-tab";

export const Route = createFileRoute("/(platform)/manage/organization/orders/$id/")({ component: Page });

function Page() {
  return (
    <OrderPage id={Route.useParams().id} side={"seller"}>
      {(order) => ({ invoices: <InvoicesTab order={order} />, milestones: <MilestonesTab order={order} /> })}
    </OrderPage>
  );
}
