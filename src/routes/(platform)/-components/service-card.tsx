import { Link } from "@tanstack/react-router";
import { ComponentProps } from "react";

import { Badge } from "#/components/ui/badge";
import ImageWrapper from "#/components/ui/wrappers/image";
import VerifiedBadge from "#/components/verified-badge";
import { Service } from "#/lib/client/schema";
import domains from "#/lib/options/domains";
import { cn, formatCount, formatPrice, getLabel } from "#/lib/utils";

export default function ServiceCard(props: ComponentProps<"div"> & { data: Service; hideSimilarityScore?: boolean }) {
  const service = props.data;
  return (
    <Link
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary hover:bg-accent/40",
        props.className,
      )}
      to="/services/$id"
      params={{ id: service.id }}
    >
      <div className={"relative aspect-[4/3] border-b"}>
        <ImageWrapper className={"size-full"} src={service.imageUrl ?? service.bannerUrl} alt={service.name} />
        {service.similarity > 0 && service.similarity < 1 && !props.hideSimilarityScore && (
          <Badge className={"absolute top-2 right-2 bg-background"} variant={"outline"}>
            {(service.similarity * 100).toFixed(0)}% match
          </Badge>
        )}
      </div>
      <div className={"flex flex-1 flex-col p-3"}>
        <p className={"truncate text-xs text-muted-foreground"}>
          {getLabel(domains, service.tags[0], service.tags[0] ?? "Uncategorized")}
        </p>
        <h3 className={"mt-1 line-clamp-2 leading-snug font-semibold"}>
          {service.name}
          {service.verified && <VerifiedBadge className={"ml-1.5 align-text-bottom"} />}
        </h3>
        <div className={"mt-auto flex flex-wrap items-baseline justify-between gap-x-2 pt-3 text-sm"}>
          <span className={"font-medium"}>
            {service.plan?.priceData ? formatPrice(service.plan.priceData) : "Contact for pricing"}
          </span>
          {service.orders > 0 && (
            <span className={"text-xs text-muted-foreground"}>{formatCount(service.orders, "order")}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
