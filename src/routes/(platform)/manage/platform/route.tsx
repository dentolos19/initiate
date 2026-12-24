import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import type { PropsWithChildren } from "react";

import Loading from "#/components/loading";
import { useSession } from "#/components/providers/session";

export const Route = createFileRoute("/(platform)/manage/platform")({ component: RouteLayout });

function RouteLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
function Layout(props: PropsWithChildren) {
  const navigate = useNavigate();
  const { loading, user } = useSession();

  useEffect(() => {
    if (loading) return;
    if (user?.type === "admin") return;
    navigate({ to: "/manage" });
  }, [loading, user, navigate]);

  if (loading) {
    return <Loading />;
  }

  if (user?.type !== "admin") {
    return null;
  }

  return props.children;
}
