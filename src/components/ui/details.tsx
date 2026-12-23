import * as React from "react";

import { cn } from "#/lib/utils";

/** A list of names and values that share dividers, such as the facts of an order. */
function Details({ className, ...props }: React.ComponentProps<"dl">) {
  return <dl className={cn("divide-y text-sm", className)} {...props} />;
}

function Detail({ children, className, label, ...props }: React.ComponentProps<"div"> & { label: string }) {
  return (
    <div className={cn("flex justify-between gap-6 py-3 first:pt-0 last:pb-0", className)} {...props}>
      <dt className={"shrink-0 text-muted-foreground"}>{label}</dt>
      <dd className={"min-w-0 text-right font-medium wrap-anywhere"}>{children}</dd>
    </div>
  );
}

export { Detail, Details };
