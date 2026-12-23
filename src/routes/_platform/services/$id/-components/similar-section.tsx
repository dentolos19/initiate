import { useEffect, useState } from "react";

import useBackend from "#/lib/backend/client";
import { Service } from "#/lib/backend/schema";
import { useParams } from "#/lib/navigation";
import Section from "#/routes/_platform/-components/section";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/_platform/-components/service-grid";

export default function SimilarSection() {
  const backend = useBackend();
  const params = useParams();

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
