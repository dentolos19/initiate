import { createFileRoute } from "@tanstack/react-router";

import Empty from "#/components/ui/empty";
import { PageHeader, PageShell, PageTitle } from "#/components/ui/page";

export const Route = createFileRoute("/(platform)/community/events/")({ component: Page });

function Page() {
  return (
    <PageShell>
      <PageHeader>
        <PageTitle>Events</PageTitle>
      </PageHeader>
      <Empty title={"No events yet"} description={"Community events are coming soon."} />
    </PageShell>
  );
}
