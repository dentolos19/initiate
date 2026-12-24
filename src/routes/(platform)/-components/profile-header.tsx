import { Fragment, type ReactNode } from "react";

import { Badge } from "#/components/ui/badge";
import ImageWrapper from "#/components/ui/wrappers/image";
import VerifiedBadge from "#/components/verified-badge";

/** The top of a service, organization, or person's page. */
export default function ProfileHeader(props: {
  actions?: ReactNode;
  bannerUrl?: string | null;
  facts: ReactNode[];
  imageUrl?: string | null;
  name: string;
  tagline?: string | null;
  tags?: (string | undefined)[];
  verified?: boolean;
}) {
  const facts = props.facts.filter(Boolean);

  return (
    <header className={"border-b"}>
      {props.bannerUrl && (
        <ImageWrapper className={"h-32 w-full border-b sm:h-52"} src={props.bannerUrl} alt={""} priority />
      )}
      <div className={"flex flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:flex-row lg:items-end lg:justify-between"}>
        <div className={"flex min-w-0 gap-4 max-sm:flex-col sm:gap-5"}>
          <ImageWrapper
            className={"size-18 shrink-0 rounded-lg border sm:size-28"}
            src={props.imageUrl}
            alt={props.name}
          />
          <div className={"min-w-0"}>
            <h1 className={"text-2xl font-bold tracking-tight text-balance sm:text-3xl"}>
              {props.name}
              {props.verified && <VerifiedBadge className={"ml-2 align-middle"} />}
            </h1>
            {props.tagline && <p className={"mt-1 text-pretty text-muted-foreground"}>{props.tagline}</p>}
            <div className={"mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-muted-foreground"}>
              {facts.map((fact, index) => (
                <Fragment key={index}>
                  {index > 0 && <span aria-hidden={"true"} className={"h-3.5 w-px bg-border"} />}
                  <span>{fact}</span>
                </Fragment>
              ))}
            </div>
            {!!props.tags?.length && (
              <div className={"mt-3 flex flex-wrap gap-1.5"}>
                {props.tags.map((tag) => (
                  <Badge key={tag} variant={"outline"}>
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
        {props.actions && <div className={"flex shrink-0 flex-wrap gap-2 max-sm:*:flex-1"}>{props.actions}</div>}
      </div>
    </header>
  );
}
