import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import type { PropsWithChildren } from "react";

import Loading from "#/components/loading";
import { useSession } from "#/components/providers/session";
import { useRouter } from "#/lib/navigation";

export const Route = createFileRoute("/(platform)/manage/platform")({ component: RouteLayout });

function RouteLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
function Layout(props: PropsWithChildren) {
  const router = useRouter();
  const { loading, user } = useSession();

  useEffect(() => {
    if (loading) return;
    if (user?.type === "admin") return;
    router.push("/manage");
  }, [loading, user, router]);

  if (loading) {
    return <Loading />;
  }

  if (user?.type !== "admin") {
    return null;
  }

  return props.children;
}
