import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import useBackend from "#/hooks/use-backend";
import ServiceListPage from "#/routes/(platform)/market/-components/service-list-page";

export const Route = createFileRoute("/(platform)/market/latest/")({ component: Page });

function Page() {
  const backend = useBackend();
  const load = useCallback(() => backend.service.latestServices(), [backend.service]);

  return <ServiceListPage description={"The newest services come first."} load={load} title={"New Services"} />;
}
