import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";

import { useAdvisor } from "#/components/providers/advisor";

export const Route = createFileRoute("/(public)")({ component: RouteLayout });

function RouteLayout() {
  const { showAdvisorButton, hideAdvisorButton } = useAdvisor();

  useEffect(() => {
    hideAdvisorButton();
    return showAdvisorButton;
  }, [hideAdvisorButton, showAdvisorButton]);

  return (
    <main className={"contents"}>
      <Outlet />
    </main>
  );
}
