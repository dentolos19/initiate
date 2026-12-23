import { Skeleton } from "#/components/ui/skeleton";
import { Service } from "#/lib/backend/schema";
import { cn } from "#/lib/utils";
import ServiceCard from "#/routes/_platform/-components/service-card";

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-6";

/** `preview` keeps to six services, or to one row where a row holds four. */
export default function ServiceGrid(props: {
  className?: string;
  hideSimilarityScore?: boolean;
  preview?: boolean;
  services: Service[];
}) {
  const services = props.preview ? props.services.slice(0, 6) : props.services;

  return (
    <div className={cn(grid, props.preview && "lg:max-2xl:[&>:nth-child(n+5)]:hidden", props.className)}>
      {services.map((service) => (
        <ServiceCard key={service.id} data={service} hideSimilarityScore={props.hideSimilarityScore} />
      ))}
    </div>
  );
}

export function ServiceGridSkeleton(props: { className?: string; count?: number }) {
  return (
    <div className={cn(grid, props.className)} role={"status"} aria-label={"Loading services"}>
      {Array.from({ length: props.count ?? 4 }, (_, index) => (
        <Skeleton key={index} className={"aspect-[4/5] rounded-lg"} />
      ))}
    </div>
  );
}
