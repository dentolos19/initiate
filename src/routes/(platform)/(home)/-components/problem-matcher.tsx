import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import type { Service } from "#/lib/client/schema";
import domains from "#/lib/options/domains";
import { cn } from "#/lib/utils";
import ServiceCard from "#/routes/(platform)/-components/service-card";

const PROBLEM_LIMIT = 5;
const SERVICES_PER_PROBLEM = 3;

const columns = ["", "sm:grid-cols-2", "sm:grid-cols-2 xl:grid-cols-3"];

/** Lists problems people have, and the services for the chosen one. Only problems with a service to show appear. */
export default function ProblemMatcher({ services }: { services?: Service[] }) {
  const [selected, setSelected] = useState<string>();

  const problems = domains
    .map((domain) => ({ ...domain, services: (services ?? []).filter(({ tags }) => tags.includes(domain.value)) }))
    .filter((domain) => domain.services.length > 0)
    .sort((a, b) => b.services.length - a.services.length)
    .slice(0, PROBLEM_LIMIT);
  const problem = problems.find(({ value }) => value === selected) ?? problems[0];
  const matches = problem?.services.slice(0, SERVICES_PER_PROBLEM) ?? [];

  if (services && !problem) return;

  return (
    <div className={"grid border-t lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)]"}>
      <ul
        aria-label={"Problems"}
        className={
          "flex max-lg:overflow-x-auto max-lg:border-b max-lg:px-4 max-lg:py-3 sm:max-lg:px-6 lg:flex-col lg:border-r"
        }
      >
        {services
          ? problems.map((item) => (
              <li key={item.value} className={"max-lg:shrink-0 lg:flex-1 lg:not-last:border-b"}>
                <button
                  aria-controls={"matches"}
                  aria-pressed={item === problem}
                  className={
                    "group flex size-full items-center gap-3 text-left text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset aria-pressed:bg-accent aria-pressed:text-accent-foreground max-lg:min-h-10 max-lg:rounded-md max-lg:px-3 lg:min-h-16 lg:px-6 lg:text-base lg:hover:bg-muted lg:aria-pressed:hover:bg-accent"
                  }
                  type={"button"}
                  onClick={() => setSelected(item.value)}
                >
                  <item.icon aria-hidden={"true"} className={"size-5 shrink-0 max-lg:hidden"} />
                  <span className={"flex-1 max-lg:hidden"}>{item.search.replace(/\.$/, "")}</span>
                  <span className={"lg:hidden"}>{item.label}</span>
                  <ArrowRightIcon
                    aria-hidden={"true"}
                    className={
                      "size-4 shrink-0 -translate-x-1 opacity-0 transition-[opacity,transform] group-aria-pressed:translate-x-0 group-aria-pressed:opacity-100 max-lg:hidden"
                    }
                  />
                </button>
              </li>
            ))
          : Array.from({ length: PROBLEM_LIMIT }, (_, index) => (
              <li key={index} className={"p-2 max-lg:w-40 max-lg:shrink-0 lg:flex-1 lg:px-6 lg:py-5"}>
                <Skeleton className={"h-6"} />
              </li>
            ))}
      </ul>

      <div id={"matches"} aria-live={"polite"} className={"flex min-w-0 flex-col gap-4 px-4 py-5 sm:px-6"}>
        {problem ? (
          <>
            {/* The key restarts the entrance when another problem is chosen. */}
            <div key={problem.value} className={cn("grid flex-1 gap-4", columns[matches.length - 1])}>
              {matches.map((service, index) => (
                <div
                  key={service.id}
                  className={cn(
                    "grid fill-mode-backwards motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in motion-safe:slide-in-from-bottom-2",
                    index > 0 && "max-sm:hidden",
                    index > 1 && "sm:max-xl:hidden",
                  )}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <ServiceCard cover data={service} />
                </div>
              ))}
            </div>
            <Button asChild className={"-ml-3 self-start"} variant={"ghost"}>
              <Link to="/search" search={{ query: problem.search }}>
                Find More for This Problem
                <ArrowRightIcon />
              </Link>
            </Button>
          </>
        ) : (
          <div
            className={"grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"}
            role={"status"}
            aria-label={"Loading services"}
          >
            <Skeleton className={"h-72 rounded-lg"} />
            <Skeleton className={"h-72 rounded-lg max-sm:hidden"} />
            <Skeleton className={"h-72 rounded-lg max-xl:hidden"} />
          </div>
        )}
      </div>
    </div>
  );
}
