import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ColumnsIcon, PlusIcon, XIcon } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";

import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import ImageWrapper from "#/components/ui/image-wrapper";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Skeleton } from "#/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#/components/ui/table";
import useBackend from "#/hooks/use-backend";
import useSearchParams from "#/hooks/use-search-params";
import type { Comparison } from "#/lib/client/market";
import type { Service } from "#/lib/client/schema";
import { pageHead } from "#/lib/seo";

const limit = 5;
const storageKey = "initiate.comparisonIds";

export const Route = createFileRoute("/(platform)/services/compare/")({
  component: Page,
  head: () => pageHead("Compare Services"),
});

function readIds(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function Page() {
  const backend = useBackend();
  const navigate = useNavigate();
  const { loading: sessionLoading } = useSession();
  const addedId = useSearchParams().get("id");

  const [attempt, setAttempt] = useState(0);
  const [comparison, setComparison] = useState<Comparison>();
  const [failed, setFailed] = useState(false);
  const [ids, setIds] = useState<string[]>();
  const [services, setServices] = useState<Service[]>();

  const saveIds = (next: string[]) => {
    localStorage.setItem(storageKey, JSON.stringify(next));
    setIds(next);
  };

  useEffect(() => {
    const saved = readIds();
    if (!addedId || saved.includes(addedId)) {
      setIds(saved);
      return;
    }
    if (saved.length >= limit) {
      toast.error(`You can compare up to ${limit} services. Remove one to add another.`);
      setIds(saved);
      return;
    }
    const next = [...saved, addedId];
    localStorage.setItem(storageKey, JSON.stringify(next));
    setIds(next);
  }, [addedId]);

  useEffect(() => {
    // The client changes once the session loads, and each comparison is a paid call.
    if (!ids || sessionLoading) return;

    let active = true;
    setComparison(undefined);
    setFailed(false);

    const load = async () => {
      const results = await Promise.allSettled(ids.map((id) => backend.service.getService(id)));
      if (!active) return;

      // A saved service may have been removed since, so compare the ones that are left.
      const found = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
      setServices(found);
      if (found.length < 2) return;

      const result = await backend.market.compareServices(found.map((service) => service.id));
      if (active) setComparison(result);
    };

    load().catch((error) => {
      console.error("Failed to compare the services.", error);
      if (active) setFailed(true);
    });

    return () => {
      active = false;
    };
  }, [attempt, backend, ids, sessionLoading]);

  const removeService = (id: string) => {
    if (!services) return;
    const next = services.filter((service) => service.id !== id);
    setServices(next);
    saveIds(next.map((service) => service.id));
    // Without this, a reload would add the service in the link again.
    if (addedId) navigate({ to: "/services/compare", replace: true });
  };

  if (services?.length === 0) {
    return (
      <PageShell>
        <Empty
          description={`Open a service and choose Compare to add it here. You can compare up to ${limit}.`}
          icon={ColumnsIcon}
          page
          title={"Nothing to Compare Yet"}
        >
          <Button asChild>
            <Link to="/market">Browse Services</Link>
          </Button>
        </Empty>
      </PageShell>
    );
  }

  // The values of each feature follow the order the comparison came back in.
  const columns = comparison?.services ?? services ?? [];

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Compare Services</PageTitle>
          <PageDescription>
            AI writes this comparison from each listing. Check the details with the provider before you buy.
          </PageDescription>
        </PageHeading>
        {services && services.length < limit && (
          <Button asChild variant={"outline"}>
            <Link to="/market">
              <PlusIcon />
              Add Service
            </Link>
          </Button>
        )}
      </PageHeader>

      {comparison?.summary && (
        <p className={"max-w-3xl px-4 pt-6 leading-7 text-pretty sm:px-6"}>{comparison.summary}</p>
      )}

      <Table
        className={"mt-2 table-fixed"}
        style={{ minWidth: columns.length > 1 ? `${7 + columns.length * 8.5}rem` : undefined }}
      >
        <colgroup>
          <col className={"w-28 sm:w-52"} />
        </colgroup>
        <TableHeader>
          <TableRow className={"hover:bg-transparent"}>
            <TableHead className={"px-4 sm:px-6"}>
              <span className={"sr-only"}>Feature</span>
            </TableHead>
            {services
              ? columns.map((service) => (
                  <TableHead key={service.id} className={"py-4 align-top whitespace-normal"}>
                    <div className={"flex items-start justify-between gap-2"}>
                      <ImageWrapper
                        alt={service.name}
                        className={"size-14 shrink-0 rounded-md object-cover"}
                        src={service.imageUrl}
                      />
                      <Button
                        aria-label={`Remove ${service.name}`}
                        size={"icon"}
                        variant={"ghost"}
                        onClick={() => removeService(service.id)}
                      >
                        <XIcon />
                      </Button>
                    </div>
                    <Link
                      className={
                        "mt-3 block rounded-sm font-semibold text-pretty text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                      }
                      to="/services/$id"
                      params={{ id: service.id }}
                    >
                      {service.name}
                    </Link>
                  </TableHead>
                ))
              : Array.from({ length: 2 }, (_, index) => (
                  <TableHead key={index} className={"py-4 align-top"}>
                    <Skeleton className={"size-14"} />
                    <Skeleton className={"mt-3 h-4 w-28"} />
                  </TableHead>
                ))}
          </TableRow>
        </TableHeader>
        {!failed && (!services || columns.length > 1) && (
          <TableBody>
            {comparison
              ? comparison.categories.map((category) => (
                  <Fragment key={category.name}>
                    <TableRow className={"bg-muted/50 hover:bg-muted/50"}>
                      <TableHead
                        className={"px-4 font-semibold text-foreground sm:px-6"}
                        colSpan={columns.length + 1}
                        scope={"colgroup"}
                      >
                        {category.name}
                      </TableHead>
                    </TableRow>
                    {category.features.map((feature) => (
                      <TableRow key={feature.name}>
                        <TableHead className={"h-auto px-4 py-3 align-top whitespace-normal sm:px-6"} scope={"row"}>
                          {feature.name}
                        </TableHead>
                        {columns.map((service, index) => (
                          <TableCell key={service.id} className={"py-3 align-top leading-6 whitespace-normal"}>
                            {feature.values[index] ?? "Not stated"}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </Fragment>
                ))
              : Array.from({ length: 6 }, (_, row) => (
                  <TableRow key={row}>
                    <TableCell className={"px-4 py-4 sm:px-6"}>
                      <Skeleton className={"h-4 w-20"} />
                    </TableCell>
                    {Array.from({ length: columns.length || 2 }, (_, index) => (
                      <TableCell key={index} className={"py-4"}>
                        <Skeleton className={"h-4 w-4/5"} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
          </TableBody>
        )}
      </Table>

      {failed && (
        <Empty description={"Your services are still saved here."} title={"We couldn't compare these services."}>
          <Button variant={"outline"} onClick={() => setAttempt((value) => value + 1)}>
            Try Again
          </Button>
        </Empty>
      )}
      {services && columns.length === 1 && !failed && (
        <Empty description={"A comparison needs at least two services."} title={"Add Another Service"}>
          <Button asChild>
            <Link to="/market">Browse Services</Link>
          </Button>
        </Empty>
      )}
    </PageShell>
  );
}
