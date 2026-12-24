import { createFileRoute } from "@tanstack/react-router";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Metric, Metrics } from "#/components/ui/metrics";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/manage/platform/(dashboard)/")({
  component: Page,
  head: () => pageHead("Platform Dashboard"),
});

function Page() {
  const { admin } = useBackend();
  const statistics = useRequest(admin.getStatistics);
  const counts = statistics.data?.counts;

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Platform Analytics</PageTitle>
          <PageDescription>Everything on Initiate right now.</PageDescription>
        </PageHeading>
      </PageHeader>
      {statistics.failed ? (
        <Empty title={"We couldn't load the totals."}>
          <Button variant={"outline"} onClick={statistics.reload}>
            Try Again
          </Button>
        </Empty>
      ) : (
        <Metrics aria-busy={statistics.loading}>
          <Metric label={"Users"} value={counts?.users.toLocaleString("en-US") ?? "–"} />
          <Metric label={"Organizations"} value={counts?.organizations.toLocaleString("en-US") ?? "–"} />
          <Metric label={"Services"} value={counts?.services.toLocaleString("en-US") ?? "–"} />
        </Metrics>
      )}
    </PageShell>
  );
}
