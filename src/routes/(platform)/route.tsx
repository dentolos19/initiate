import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ReactNode } from "react";

import AppShell from "#/components/app-shell";

export const Route = createFileRoute("/(platform)")({ component: RouteLayout });

function RouteLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
function Layout(props: { children: ReactNode }) {
  return <AppShell>{props.children}</AppShell>;
}
