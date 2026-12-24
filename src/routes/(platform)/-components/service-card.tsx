import { Link } from "@tanstack/react-router";

import { Badge } from "#/components/ui/badge";
import ImageWrapper from "#/components/ui/image-wrapper";
import VerifiedBadge from "#/components/verified-badge";
import type { Service } from "#/lib/client/schema";
import domains from "#/lib/options/domains";
import { cn, formatCount, formatPrice, getLabel } from "#/lib/utils";

/** With `cover`, the picture fills the height the card has left, so cards of different widths share one height. */
export default function ServiceCard(props: { cover?: boolean; data: Service; hideSimilarityScore?: boolean }) {
  const service = props.data;
  return (
    <Link
      className={
        "flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary hover:bg-accent/40"
      }
      to="/services/$id"
      params={{ id: service.id }}
    >
      <div className={cn("relative border-b", props.cover ? "min-h-48 flex-1" : "aspect-video")}>
        <ImageWrapper
          className={cn("size-full", props.cover && "absolute inset-0")}
          src={service.bannerUrl ?? service.imageUrl}
          alt={service.name}
        />
        {service.similarity > 0 && service.similarity < 1 && !props.hideSimilarityScore && (
          <Badge className={"absolute top-2 right-2 bg-background"} variant={"outline"}>
            {(service.similarity * 100).toFixed(0)}% match
          </Badge>
        )}
      </div>
      <div className={cn("flex flex-col p-3", !props.cover && "flex-1")}>
        <div className={"flex items-center gap-3"}>
          {/* Without a banner, the picture above is already the logo or the initials. */}
          {service.bannerUrl && (
            <ImageWrapper
              className={"size-10 shrink-0 rounded-md border max-sm:hidden"}
              src={service.imageUrl}
              alt={""}
            />
          )}
          <div className={"min-w-0"}>
            <h3 className={"line-clamp-2 leading-snug font-semibold"}>
              {service.name}
              {service.verified && <VerifiedBadge className={"ml-1.5 align-text-bottom"} />}
            </h3>
            <p className={"truncate text-xs text-muted-foreground"}>
              {getLabel(domains, service.tags[0], service.tags[0] ?? "Uncategorized")}
            </p>
          </div>
        </div>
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
