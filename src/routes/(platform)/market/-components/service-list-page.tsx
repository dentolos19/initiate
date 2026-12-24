import { Link } from "@tanstack/react-router";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageContent, PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { useRequest } from "#/hooks/use-request";
import type { Service } from "#/lib/client/schema";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";

/** A full list behind one of the market's sections. */
export default function ServiceListPage(props: {
  description: string;
  /** Keep this stable between renders. */
  load: () => Promise<Service[]>;
  title: string;
}) {
  const { data: services, failed, loading } = useRequest(props.load);

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>{props.title}</PageTitle>
          <PageDescription>{props.description}</PageDescription>
        </PageHeading>
        <Button variant={"outline"} asChild>
          <Link to="/market">All of the Market</Link>
        </Button>
      </PageHeader>
      <PageContent>
        <h2 className={"sr-only"}>Services</h2>
        {loading && <ServiceGridSkeleton count={8} />}
        {failed && (
          <Empty title={"Services could not load"} description={"Check your connection, then refresh the page."} />
        )}
        {services?.length === 0 && <Empty title={"No services yet"} />}
        {!!services?.length && <ServiceGrid hideSimilarityScore services={services} />}
      </PageContent>
    </PageShell>
  );
}
