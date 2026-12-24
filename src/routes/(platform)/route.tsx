import { createFileRoute, Outlet } from "@tanstack/react-router";

import AppShell from "#/components/app-shell";

export const Route = createFileRoute("/(platform)")({ component: RouteLayout });

function RouteLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
