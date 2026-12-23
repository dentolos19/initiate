import * as React from "react";

import { cn } from "#/lib/utils";

/** A row of related numbers that share dividers. Two sit side by side on phones, so the page below stays in view. */
function Metrics({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden border-b bg-border sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none",
        className,
      )}
      {...props}
    />
  );
}

function Metric({
  className,
  hint,
  label,
  value,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & { hint?: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div
      className={cn(
        "min-w-0 bg-background px-4 py-4 last:odd:col-span-2 sm:px-6 sm:py-5 sm:last:odd:col-span-1",
        className,
      )}
      {...props}
    >
      <dt className={"text-sm text-muted-foreground"}>{label}</dt>
      <dd className={"mt-1 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl"}>{value}</dd>
      {hint && <dd className={"mt-0.5 text-xs text-muted-foreground"}>{hint}</dd>}
    </div>
  );
}

export { Metric, Metrics };
