import { createFileRoute, Link } from "@tanstack/react-router";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/manage/organization/services/$id/orders/")({
  component: Page,
  head: () => pageHead("Service Orders"),
});

function Page() {
  return (
    <Empty
      description={"Orders for a single service aren't available yet. You can see every order in one list."}
      page
      title={"Service Orders"}
    >
      <Button asChild>
        <Link to="/manage/organization/orders">All Orders</Link>
      </Button>
    </Empty>
  );
}
