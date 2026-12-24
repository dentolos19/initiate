import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import useBackend from "#/hooks/use-backend";
import { publicHead } from "#/lib/seo";
import ServiceListPage from "#/routes/(platform)/market/-components/service-list-page";

export const Route = createFileRoute("/(platform)/market/latest/")({
  component: Page,
  head: () => publicHead("/market/latest", "New Services", "The newest AI and software services on Initiate."),
});

function Page() {
  const backend = useBackend();
  const load = useCallback(() => backend.service.latestServices(), [backend.service]);

  return <ServiceListPage description={"The newest services come first."} load={load} title={"New Services"} />;
}
