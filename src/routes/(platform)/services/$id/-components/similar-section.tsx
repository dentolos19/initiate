import { useCallback } from "react";

import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import Section from "#/routes/(platform)/-components/section";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";

export default function SimilarSection({ serviceId }: { serviceId: string }) {
  const backend = useBackend();

  const load = useCallback(async () => {
    const services = await backend.service.similarServices(serviceId);
    return services.filter((service) => service.id !== serviceId).slice(0, 4);
  }, [backend.service, serviceId]);
  const { data: services, loading } = useRequest(load);

  if (!loading && !services?.length) return null;

  return (
    <Section title={"Similar Services"}>
      {services ? <ServiceGrid services={services} /> : <ServiceGridSkeleton />}
    </Section>
  );
}
