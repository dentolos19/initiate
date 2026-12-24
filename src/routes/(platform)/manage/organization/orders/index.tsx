import { createFileRoute } from "@tanstack/react-router";

import { pageHead } from "#/lib/seo";
import OrderList from "#/routes/(platform)/manage/-components/order-list";

export const Route = createFileRoute("/(platform)/manage/organization/orders/")({
  component: Page,
  head: () => pageHead("Organization Orders"),
});

function Page() {
  return <OrderList side={"seller"} />;
}
