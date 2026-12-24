import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BuildingIcon } from "lucide-react";
import type { PropsWithChildren } from "react";

import Loading from "#/components/loading";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import Link from "#/lib/navigation";

export const Route = createFileRoute("/(platform)/manage/organization")({ component: RouteLayout });

function RouteLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
function Layout(props: PropsWithChildren) {
  const { loading, organization } = useSession();

  if (loading) {
    return <Loading />;
  }

  if (!organization) {
    return (
      <Empty
        description={
          "Create one to list services, answer problems, and manage orders. If you belong to one, switch to it in the menu."
        }
        icon={BuildingIcon}
        page
        title={"You're not using an organization."}
      >
        <Button asChild>
          <Link href={"/manage/organization/new"}>Create Organization</Link>
        </Button>
      </Empty>
    );
  }

  return props.children;
}
