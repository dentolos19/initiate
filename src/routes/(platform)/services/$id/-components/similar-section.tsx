import { useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import useBackend from "#/hooks/use-backend";
import { Service } from "#/lib/client/schema";
import Section from "#/routes/(platform)/-components/section";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";

export default function SimilarSection() {
  const backend = useBackend();
  const params = useParams({ strict: false });

  const id = params.id as string;

  const [services, setServices] = useState<Service[]>();

  useEffect(() => {
    let active = true;
    setServices(undefined);
    backend.service
      .similarServices(id)
      .then((services) => {
        if (active) setServices(services.filter((service) => service.id !== id).slice(0, 4));
      })
      .catch((error: Error) => {
        console.error(error);
        if (active) setServices([]);
      });
    return () => {
      active = false;
    };
  }, [backend.service, id]);

  if (services?.length === 0) return null;

  return (
    <Section title={"Similar Services"}>
      {services ? <ServiceGrid services={services} /> : <ServiceGridSkeleton />}
    </Section>
  );
}
