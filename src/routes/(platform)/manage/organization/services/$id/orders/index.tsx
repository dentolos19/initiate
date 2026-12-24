import { createFileRoute } from "@tanstack/react-router";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import Link from "#/lib/navigation";

export const Route = createFileRoute("/(platform)/manage/organization/services/$id/orders/")({ component: Page });

function Page() {
  return (
    <Empty
      description={"Orders for a single service aren't available yet. You can see every order in one list."}
      page
      title={"Service Orders"}
    >
      <Button asChild>
        <Link href={"/manage/organization/orders"}>All Orders</Link>
      </Button>
    </Empty>
  );
}
