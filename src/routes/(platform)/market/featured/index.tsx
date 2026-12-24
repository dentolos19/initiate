import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import useBackend from "#/hooks/use-backend";
import { pageHead } from "#/lib/seo";
import ServiceListPage from "#/routes/(platform)/market/-components/service-list-page";

export const Route = createFileRoute("/(platform)/market/featured/")({
  component: Page,
  head: () => pageHead("Recommended Services"),
});

function Page() {
  const backend = useBackend();
  const load = useCallback(() => backend.service.relevantServices(), [backend.service]);

  return (
    <ServiceListPage
      description={"Based on the interests in your profile."}
      load={load}
      title={"Recommended Services"}
    />
  );
}
