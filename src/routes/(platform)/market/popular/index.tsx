import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import useBackend from "#/hooks/use-backend";
import { publicHead } from "#/lib/seo";
import ServiceListPage from "#/routes/(platform)/market/-components/service-list-page";

export const Route = createFileRoute("/(platform)/market/popular/")({
  component: Page,
  head: () =>
    publicHead(
      "/market/popular",
      "Popular Services",
      "The AI and software services that people on Initiate like most.",
    ),
});

function Page() {
  const backend = useBackend();
  const load = useCallback(() => backend.service.popularServices(), [backend.service]);

  return <ServiceListPage description={"The services people like most."} load={load} title={"Popular Services"} />;
}
