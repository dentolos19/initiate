import * as React from "react";

import { cn } from "#/lib/utils";

/** Groups fields under what they are for: beside them on wide screens, above them on narrow ones. */
function FormSection({
  children,
  className,
  description,
  title,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & { description?: React.ReactNode; title: string }) {
  const id = React.useId();

  return (
    <section
      aria-labelledby={id}
      className={cn(
        "grid gap-x-10 gap-y-5 border-b px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[16rem_minmax(0,44rem)]",
        className,
      )}
      {...props}
    >
      <div>
        <h2 id={id} className={"font-semibold"}>
          {title}
        </h2>
        {description && <p className={"mt-1 text-sm leading-6 text-pretty text-muted-foreground"}>{description}</p>}
      </div>
      <div className={"flex min-w-0 flex-col gap-5"}>{children}</div>
    </section>
  );
}

/** Keeps the actions of a long form in reach while its fields scroll. */
function FormActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3 sm:px-6 lg:pl-[calc(16rem+2.5rem+1.5rem)]",
        className,
      )}
      {...props}
    />
  );
}

export { FormActions, FormSection };
