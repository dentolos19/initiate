import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import useBackend from "#/lib/backend/client";
import ServiceListPage from "#/routes/_platform/market/-components/service-list-page";

export const Route = createFileRoute("/_platform/market/popular/")({ component: Page });

function Page() {
  const backend = useBackend();
  const load = useCallback(() => backend.service.popularServices(), [backend.service]);

  return <ServiceListPage description={"The services people like most."} load={load} title={"Popular Services"} />;
}
