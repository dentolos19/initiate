import "#/components/ui/custom/rich/rich.styles.css";

import { ComponentProps } from "react";

import { sanitizeHtml } from "#/lib/sanitize";

export function RichViewer(props: ComponentProps<"article"> & { content: string }) {
  return (
    <article
      className={"prose prose-sm max-w-none dark:prose-invert"}
      // nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml -- sanitizeHtml strips scripts, handlers, and unsafe URLs.
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(props.content) }}
    />
  );
}
