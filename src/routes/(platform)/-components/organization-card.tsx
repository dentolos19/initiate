import { Link } from "@tanstack/react-router";
import { ComponentProps } from "react";

import ImageWrapper from "#/components/ui/wrappers/image";
import VerifiedBadge from "#/components/verified-badge";
import { Organization } from "#/lib/client/schema";
import industries from "#/lib/options/industries";
import { cn, formatCount, getLabel } from "#/lib/utils";

export default function OrganizationCard(props: ComponentProps<"div"> & { data: Organization }) {
  const organization = props.data;
  return (
    <Link
      className={cn(
        "flex min-w-0 items-center gap-4 rounded-lg border bg-card p-4 transition-colors hover:border-primary hover:bg-accent/40",
        props.className,
      )}
      to="/organizations/$id"
      params={{ id: organization.id }}
    >
      <ImageWrapper
        className={"size-14 shrink-0 rounded-lg border"}
        src={organization.imageUrl}
        alt={organization.name}
      />
      <div className={"min-w-0"}>
        <h3 className={"truncate font-semibold"}>
          {organization.name}
          {organization.verified && <VerifiedBadge className={"ml-1.5 align-text-bottom"} />}
        </h3>
        {organization.tagline && <p className={"truncate text-sm text-muted-foreground"}>{organization.tagline}</p>}
        <p className={"mt-1 truncate text-xs text-muted-foreground"}>
          {[
            organization.tags[0] && getLabel(industries, organization.tags[0], organization.tags[0]),
            formatCount(organization.likes, "like"),
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>
    </Link>
  );
}
