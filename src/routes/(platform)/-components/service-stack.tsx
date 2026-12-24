import { Link } from "@tanstack/react-router";
import { ComponentProps } from "react";

import ImageWrapper from "#/components/ui/wrappers/image";
import VerifiedBadge from "#/components/verified-badge";
import { Service } from "#/lib/client/schema";
import { cn, formatCount, formatPrice } from "#/lib/utils";

export default function ServiceStack(props: ComponentProps<"a"> & { data: Service }) {
  const service = props.data;
  return (
    <Link
      {...props}
      className={cn("flex items-start gap-4 px-4 py-4 transition-colors hover:bg-muted/50 sm:px-6", props.className)}
      to="/services/$id"
      params={{ id: service.id }}
    >
      <ImageWrapper
        className={"size-16 shrink-0 rounded-lg border sm:size-20"}
        src={service.imageUrl}
        alt={service.name}
      />
      <div className={"min-w-0 flex-1"}>
        <h3 className={"leading-snug font-semibold"}>
          {service.name}
          {service.verified && <VerifiedBadge className={"ml-1.5 align-text-bottom"} />}
        </h3>
        {service.tagline && <p className={"mt-0.5 text-sm text-muted-foreground"}>{service.tagline}</p>}
        <div className={"mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm"}>
          <span className={"font-medium"}>
            {service.plan?.priceData ? formatPrice(service.plan.priceData) : "Contact for pricing"}
          </span>
          <span className={"text-muted-foreground"}>{formatCount(service.orders, "order")}</span>
          <span className={"text-muted-foreground"}>{formatCount(service.likes, "like")}</span>
          {service.similarity > 0 && service.similarity < 1 && (
            <span className={"text-muted-foreground"}>{(service.similarity * 100).toFixed(0)}% match</span>
          )}
        </div>
      </div>
    </Link>
  );
}
