import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import { Metric, Metrics } from "#/components/ui/metrics";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { useStateUrl } from "#/hooks/use-state-url";
import { pageHead } from "#/lib/seo";
import { formatSums } from "#/lib/utils";
import InvoiceTable from "#/routes/(platform)/manage/(user)/invoices/-components/invoice-table";

export const Route = createFileRoute("/(platform)/manage/(user)/invoices/")({
  component: Page,
  head: () => pageHead("Invoices"),
});

const filters = [
  { label: "All", value: "all" },
  { label: "Open", value: "open" },
  { label: "Paid", value: "paid" },
  { label: "Refunded", value: "refunded" },
  { label: "Void", value: "void" },
];

function Page() {
  const backend = useBackend();
  const [filter, setFilter] = useStateUrl("filter", "all");

  const load = useCallback(
    () => backend.user.getUserInvoices("current", 1, 50, filter === "all" ? undefined : filter),
    [backend.user, filter],
  );
  const invoices = useRequest(load);
  const loadStatistics = useCallback(() => backend.user.getUserInvoiceStatistics(), [backend.user]);
  const statistics = useRequest(loadStatistics);

  const getHint = (key: "open" | "paid" | "refunded" | "total") => {
    const sums = statistics.data?.amounts[key];
    return sums?.length ? formatSums(sums) : undefined;
  };

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Invoices</PageTitle>
          <PageDescription>
            What sellers billed you for. Payments here are simulated, and no money moves.
          </PageDescription>
        </PageHeading>
      </PageHeader>

      {!statistics.failed && (
        <Metrics aria-busy={statistics.loading}>
          <Metric hint={getHint("total")} label={"All Invoices"} value={statistics.data?.totalInvoices ?? "–"} />
          <Metric hint={getHint("open")} label={"To Pay"} value={statistics.data?.openInvoices ?? "–"} />
          <Metric hint={getHint("paid")} label={"Paid"} value={statistics.data?.paidInvoices ?? "–"} />
          <Metric hint={getHint("refunded")} label={"Refunded"} value={statistics.data?.refundedInvoices ?? "–"} />
        </Metrics>
      )}

      <Tabs className={"gap-0"} value={filter} onValueChange={setFilter}>
        <TabsList aria-label={"Filter Invoices"} variant={"line"}>
          {filters.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={filter}>
          <InvoiceTable
            emptyDescription={filter === "all" ? "Sellers bill you here after you order a service." : undefined}
            emptyTitle={filter === "all" ? "No Invoices Yet" : `No ${filter} invoices`}
            request={invoices}
            showOrder
          />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
