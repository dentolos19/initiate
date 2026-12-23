import { getToolName, isToolUIPart, type UIMessage as Message } from "ai";
import Markdown from "react-markdown";

import ImageWrapper from "#/components/ui/wrappers/image";
import { Service, serviceSchema } from "#/lib/backend/schema";
import Link from "#/lib/navigation";
import { cn } from "#/lib/utils";

function SearchServicesWidget(props: { data: Service[] }) {
  return (
    <div className={"flex flex-col gap-2"}>
      {props.data.map((service) => (
        <Link
          key={service.id}
          className={"flex overflow-hidden rounded-lg border bg-card shadow-lg hover:bg-card/80"}
          href={`/services/${service.id}`}
        >
          <ImageWrapper className={"size-16"} src={service.imageUrl} />
          <div className={"p-2"}>
            <h3 className={"line-clamp-1 text-lg font-bold"}>{service.name}</h3>
            <p className={"line-clamp-1 text-sm text-muted-foreground"}>{service.tagline || "No tagline available."}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function AdvisorMessage(props: { data: Message }) {
  return (
    <div className={"flex flex-col"}>
      <div className={cn("w-max max-w-[80%]", props.data.role === "user" && "self-end")}>
        <div
          className={cn(
            "prose prose-sm rounded-lg bg-secondary p-2 shadow-lg dark:prose-invert",
            props.data.role === "user" && "bg-primary text-primary-foreground",
          )}
        >
          <Markdown>
            {props.data.parts
              .filter((part) => part.type === "text")
              .map((part) => part.text)
              .join("")}
          </Markdown>
        </div>
        {props.data.parts && (
          <div className={"mt-2"}>
            {props.data.parts.map((part) => {
              if (!isToolUIPart(part)) return null;

              const toolName = getToolName(part);
              const { toolCallId, state } = part;

              if (state !== "output-available") return null;

              if (toolName === "searchServices") {
                const services = serviceSchema.array().parse(part.output);
                return <SearchServicesWidget key={toolCallId} data={services} />;
              }
            })}
          </div>
        )}
      </div>
    </div>
  );
}
