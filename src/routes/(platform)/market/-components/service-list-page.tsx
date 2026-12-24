import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageContent, PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Service } from "#/lib/client/schema";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";

/** A full list behind one of the market's sections. */
export default function ServiceListPage(props: {
  description: string;
  /** Keep this stable between renders. */
  load: () => Promise<Service[]>;
  title: string;
}) {
  const { load } = props;
  const [status, setStatus] = useState<"error" | "loading" | "ready">("loading");
  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    load()
      .then((services) => {
        if (!active) return;
        setServices(services);
        setStatus("ready");
      })
      .catch((error) => {
        console.error(error);
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [load]);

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
        {status === "loading" && <ServiceGridSkeleton count={8} />}
        {status === "error" && (
          <Empty title={"Services could not load"} description={"Check your connection, then refresh the page."} />
        )}
        {status === "ready" && services.length === 0 && <Empty title={"No services yet"} />}
        {status === "ready" && services.length > 0 && <ServiceGrid hideSimilarityScore services={services} />}
      </PageContent>
    </PageShell>
  );
}
