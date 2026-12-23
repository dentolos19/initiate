import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";

import { useAdvisor } from "#/lib/providers/advisor";
import { LayoutProps } from "#/types";

export const Route = createFileRoute("/_standalone")({ component: RouteLayout });

function RouteLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
function Layout(props: LayoutProps) {
  const { showAdvisorButton, hideAdvisorButton } = useAdvisor();

  useEffect(() => {
    hideAdvisorButton();
    return () => {
      showAdvisorButton();
    };
  }, [hideAdvisorButton, showAdvisorButton]);

  return <main className={"contents"}>{props.children}</main>;
}
