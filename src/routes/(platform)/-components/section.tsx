import { type ReactNode, useId } from "react";

import { cn } from "#/lib/utils";

/** A titled part of a public page. Sections share dividers instead of sitting in cards. */
export default function Section(props: {
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  description?: ReactNode;
  /** Lets a link elsewhere open the page at this section. */
  id?: string;
  title: string;
}) {
  const id = useId();

  return (
    <section
      id={props.id}
      aria-labelledby={id}
      className={cn("min-w-0 border-b px-4 py-6 last:border-b-0 sm:px-6", props.className)}
    >
      <div className={"mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2"}>
        <div className={"min-w-0"}>
          <h2 id={id} className={"text-lg font-semibold tracking-tight"}>
            {props.title}
          </h2>
          {props.description && <p className={"mt-0.5 text-sm text-muted-foreground"}>{props.description}</p>}
        </div>
        {props.action}
      </div>
      {props.children}
    </section>
  );
}
