import { createFileRoute } from "@tanstack/react-router";

import OrderPage from "#/routes/_platform/manage/-components/order-page";
import InvoicesTab from "#/routes/_platform/manage/organization/orders/$id/-components/invoices-tab";
import MilestonesTab from "#/routes/_platform/manage/organization/orders/$id/-components/milestones-tab";

export const Route = createFileRoute("/_platform/manage/organization/orders/$id/")({ component: Page });

function Page() {
  return (
    <OrderPage side={"seller"}>
      {(order) => ({ invoices: <InvoicesTab order={order} />, milestones: <MilestonesTab order={order} /> })}
    </OrderPage>
  );
}
