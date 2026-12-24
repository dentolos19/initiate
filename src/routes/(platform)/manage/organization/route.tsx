import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { BuildingIcon } from "lucide-react";

import Loading from "#/components/loading";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";

export const Route = createFileRoute("/(platform)/manage/organization")({ component: RouteLayout });

function RouteLayout() {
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
          <Link to="/manage/organization/new">Create Organization</Link>
        </Button>
      </Empty>
    );
  }

  return <Outlet />;
}
