import { createFileRoute } from "@tanstack/react-router";

import OrderList from "#/routes/(platform)/manage/-components/order-list";

export const Route = createFileRoute("/(platform)/manage/(user)/orders/")({ component: Page });

function Page() {
  return <OrderList side={"buyer"} />;
}
