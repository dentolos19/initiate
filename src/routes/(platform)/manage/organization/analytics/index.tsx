import { createFileRoute, Link } from "@tanstack/react-router";
import { SparklesIcon } from "lucide-react";
import { useCallback, useState } from "react";
import Markdown from "react-markdown";
import { toast } from "sonner";

import LoadingSpinner from "#/components/loading-spinner";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "#/components/ui/dialog";
import Empty from "#/components/ui/empty";
import { Metric, Metrics } from "#/components/ui/metrics";
import { PageDescription, PageHeader, PageHeading, PageSection, PageShell, PageTitle } from "#/components/ui/page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import { Skeleton } from "#/components/ui/skeleton";
import StatusBadge from "#/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableMessage,
  TableRow,
  TableSkeleton,
} from "#/components/ui/table";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { useStateUrl } from "#/hooks/use-state-url";
import type { DashboardInsights } from "#/lib/client/dashboard";
import { pageHead } from "#/lib/seo";
import { formatDate, formatSums } from "#/lib/utils";
import RevenueChart from "#/routes/(platform)/manage/organization/analytics/-components/revenue-chart";

export const Route = createFileRoute("/(platform)/manage/organization/analytics/")({
  component: Page,
  head: () => pageHead("Organization Analytics"),
});

const periods = [
  { label: "Last 7 Days", value: "7" },
  { label: "Last 30 Days", value: "30" },
  { label: "Last 90 Days", value: "90" },
];

function Page() {
  const backend = useBackend();
  const { organization } = useSession();
  const organizationId = organization?.id;
  const [days, setDays] = useStateUrl("days", "30");
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [insights, setInsights] = useState<DashboardInsights>();

  // The API reads the organization from the session, so a switch has to load everything again.
  const loadPeriod = useCallback(async () => {
    void organizationId;
    const [chart, metrics] = await Promise.all([
      backend.dashboard.getRevenueChart(Number(days)),
      backend.dashboard.getMetrics(Number(days)),
    ]);
    return { chart, metrics };
  }, [backend.dashboard, days, organizationId]);
  const period = useRequest(loadPeriod);

  const loadRecords = useCallback(async () => {
    void organizationId;
    const [services, transactions] = await Promise.all([
      backend.dashboard.getTopServices(),
      backend.dashboard.getRecentTransactions(),
    ]);
    return { services, transactions };
  }, [backend.dashboard, organizationId]);
  const records = useRequest(loadRecords);

  const handleInsights = async () => {
    setInsights(undefined);
    setInsightsOpen(true);
    try {
      setInsights(await backend.dashboard.getInsights());
    } catch (error) {
      console.error("Failed to write the insights.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't write the insights.");
      setInsightsOpen(false);
    }
  };

  const metrics = period.data?.metrics;

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Transaction Analytics</PageTitle>
          <PageDescription>What your organization earned, and from which services.</PageDescription>
        </PageHeading>
        <div className={"flex flex-wrap gap-2"}>
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger aria-label={"Period"} className={"w-40"}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periods.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant={"outline"} onClick={handleInsights}>
            <SparklesIcon />
            AI Insights
          </Button>
        </div>
      </PageHeader>

      {period.failed ? (
        <Empty className={"border-b"} title={"We couldn't load your numbers."}>
          <Button variant={"outline"} onClick={period.reload}>
            Try Again
          </Button>
        </Empty>
      ) : (
        <>
          <Metrics aria-busy={period.loading}>
            <Metric label={"Revenue"} value={metrics ? formatSums(metrics.revenue) : "–"} />
            <Metric label={"Orders"} value={metrics?.orders ?? "–"} />
            <Metric label={"Average Paid Order"} value={metrics ? formatSums(metrics.averageOrder) : "–"} />
            <Metric label={"All-Time Revenue"} value={metrics ? formatSums(metrics.totalRevenue) : "–"} />
          </Metrics>
          <PageSection className={"px-4 py-6 sm:px-6"}>
            <h2 className={"mb-4 font-semibold"}>Revenue by Day</h2>
            {period.loading && <Skeleton className={"h-64 w-full"} />}
            {period.data && !period.data.chart.series.length && (
              <Empty
                className={"py-12"}
                description={"Revenue appears here on the day a buyer pays an invoice."}
                title={"No payments in this period"}
              />
            )}
            {!!period.data?.chart.series.length && <RevenueChart data={period.data.chart} />}
          </PageSection>
        </>
      )}

      {records.failed ? (
        <Empty className={"border-b"} title={"We couldn't load your services and orders."}>
          <Button variant={"outline"} onClick={records.reload}>
            Try Again
          </Button>
        </Empty>
      ) : (
        <div className={"grid border-b 2xl:grid-cols-2 2xl:divide-x"}>
          <section className={"min-w-0"}>
            <h2 className={"px-4 pt-6 pb-2 font-semibold sm:px-6"}>Services by Revenue</h2>
            <Table stacked>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead className={"text-right"}>Orders</TableHead>
                  <TableHead className={"text-right"}>Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.loading && <TableSkeleton columns={3} />}
                {records.data?.services.length === 0 && (
                  <TableMessage columns={3}>
                    <Empty title={"No Services Yet"} />
                  </TableMessage>
                )}
                {records.data?.services.map((service) => (
                  <TableRow key={service.id}>
                    <TableCell className={"whitespace-normal"}>
                      <Link
                        className={"font-medium hover:underline"}
                        to="/manage/organization/services/$id"
                        params={{ id: service.id }}
                      >
                        {service.name}
                      </Link>
                    </TableCell>
                    <TableCell className={"tabular-nums md:text-right"} data-label={"Orders"}>
                      {service.sales}
                    </TableCell>
                    <TableCell className={"tabular-nums md:text-right"} data-label={"Revenue"}>
                      {formatSums(service.revenue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
          <section className={"min-w-0 max-2xl:border-t"}>
            <h2 className={"px-4 pt-6 pb-2 font-semibold sm:px-6"}>Recent Orders</h2>
            <Table stacked>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Placed</TableHead>
                  <TableHead className={"text-right"}>Invoiced</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.loading && <TableSkeleton columns={4} />}
                {records.data?.transactions.length === 0 && (
                  <TableMessage columns={4}>
                    <Empty title={"No Orders Yet"} />
                  </TableMessage>
                )}
                {records.data?.transactions.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className={"whitespace-normal"}>
                      <Link
                        className={"font-medium hover:underline"}
                        to="/manage/organization/orders/$id"
                        params={{ id: order.id }}
                      >
                        {order.service}
                      </Link>
                      <p className={"text-muted-foreground"}>{order.customer}</p>
                    </TableCell>
                    <TableCell data-label={"Status"}>
                      <StatusBadge kind={"order"} status={order.status} />
                    </TableCell>
                    <TableCell className={"md:text-muted-foreground"} data-label={"Placed"}>
                      {formatDate(order.date)}
                    </TableCell>
                    <TableCell className={"tabular-nums md:text-right"} data-label={"Invoiced"}>
                      {order.amount.length ? formatSums(order.amount) : <span aria-label={"No invoice"}>–</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </div>
      )}

      <Dialog open={insightsOpen} onOpenChange={setInsightsOpen}>
        <DialogContent className={"sm:max-w-2xl"}>
          <DialogHeader>
            <DialogTitle>AI Insights</DialogTitle>
            <DialogDescription>
              {insights
                ? `Written by AI from ${insights.dataAnalyzed.totalTransactions} orders and ${insights.dataAnalyzed.servicesAnalyzed} services. Check it before you act on it.`
                : "Reading your orders, revenue, and services."}
            </DialogDescription>
          </DialogHeader>
          {insights ? (
            <div className={"prose prose-sm max-w-none dark:prose-invert"}>
              <Markdown>{insights.insights}</Markdown>
            </div>
          ) : (
            <div className={"py-12"} role={"status"}>
              <LoadingSpinner />
              <span className={"sr-only"}>Writing the insights</span>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
