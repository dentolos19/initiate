import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import type { PropsWithChildren } from "react";

import { useAdvisor } from "#/components/providers/advisor";

export const Route = createFileRoute("/(public)")({ component: RouteLayout });

function RouteLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
function Layout(props: PropsWithChildren) {
  const { showAdvisorButton, hideAdvisorButton } = useAdvisor();

  useEffect(() => {
    hideAdvisorButton();
    return () => {
      showAdvisorButton();
    };
  }, [hideAdvisorButton, showAdvisorButton]);

  return <main className={"contents"}>{props.children}</main>;
}
