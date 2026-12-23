import { createFileRoute } from "@tanstack/react-router";

import OrderList from "#/routes/_platform/manage/-components/order-list";

export const Route = createFileRoute("/_platform/manage/organization/orders/")({ component: Page });

function Page() {
  return <OrderList side={"seller"} />;
}
