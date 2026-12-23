import type { LucideIcon } from "lucide-react";
import * as React from "react";

import { cn } from "#/lib/utils";

/** Says why a region has nothing to show, and offers the next step as its child. */
export default function Empty({
  children,
  className,
  description,
  icon: Icon,
  page,
  title,
  ...props
}: React.ComponentProps<"div"> & {
  description?: React.ReactNode;
  icon?: LucideIcon;
  /** Set when this is all the page shows, so its title becomes the page's heading. */
  page?: boolean;
  title: string;
}) {
  const Title = page ? "h1" : "p";

  return (
    <div
      className={cn("flex flex-col items-center px-4 py-14 text-center whitespace-normal", page && "py-24", className)}
      {...props}
    >
      {Icon && <Icon className={"mb-3 size-6 text-muted-foreground"} aria-hidden={"true"} />}
      <Title className={cn("font-medium text-balance", page && "text-xl font-semibold tracking-tight")}>{title}</Title>
      {description && <p className={"mt-1 max-w-md text-sm text-pretty text-muted-foreground"}>{description}</p>}
      {children && <div className={"mt-4 flex flex-wrap justify-center gap-2"}>{children}</div>}
    </div>
  );
}
