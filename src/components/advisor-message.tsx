import { Link } from "@tanstack/react-router";
import { getToolName, isToolUIPart, type UIMessage as Message } from "ai";
import Markdown from "react-markdown";

import ImageWrapper from "#/components/ui/image-wrapper";
import { type Service, serviceSchema } from "#/lib/client/schema";

function ServiceResults({ services }: { services: Service[] }) {
  return (
    <ul className={"divide-y rounded-lg border"}>
      {services.map((service) => (
        <li key={service.id}>
          <Link
            className={
              "flex items-center gap-3 p-3 outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
            }
            to="/services/$id"
            params={{ id: service.id }}
          >
            <ImageWrapper className={"size-10 shrink-0 rounded-md"} src={service.imageUrl} alt={service.name} />
            <span className={"min-w-0"}>
              <span className={"block truncate text-sm font-medium"}>{service.name}</span>
              {service.tagline && (
                <span className={"block truncate text-sm text-muted-foreground"}>{service.tagline}</span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function AdvisorMessage({ data }: { data: Message }) {
  const text = data.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");

  if (data.role === "user") {
    return (
      <p
        className={
          "ml-auto w-fit max-w-[85%] rounded-lg bg-primary px-3 py-2 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-primary-foreground"
        }
      >
        {text}
      </p>
    );
  }

  return (
    <div className={"flex max-w-prose min-w-0 flex-col gap-3"}>
      {text && (
        <div className={"prose prose-sm max-w-none wrap-anywhere dark:prose-invert"}>
          <Markdown>{text}</Markdown>
        </div>
      )}
      {data.parts.map((part) => {
        if (!isToolUIPart(part) || part.state !== "output-available") return null;
        if (getToolName(part) !== "searchServices") return null;
        const services = serviceSchema.array().safeParse(part.output);
        if (!services.success || !services.data.length) return null;
        return <ServiceResults key={part.toolCallId} services={services.data} />;
      })}
    </div>
  );
}
