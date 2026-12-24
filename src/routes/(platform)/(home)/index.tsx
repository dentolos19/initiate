import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

import PathLink from "#/components/path-link";
import { useAdvisor } from "#/components/providers/advisor";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageShell } from "#/components/ui/page";
import { Skeleton } from "#/components/ui/skeleton";
import useBackend from "#/hooks/use-backend";
import type { CommunityPost } from "#/lib/client/community";
import type { Service } from "#/lib/client/schema";
import domains from "#/lib/options/domains";
import { homeHead } from "#/lib/seo";
import { formatAmount } from "#/lib/utils";
import Section from "#/routes/(platform)/-components/section";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";

export const Route = createFileRoute("/(platform)/(home)/")({ component: Page, head: homeHead });

// Real sentences show people that they can describe a problem instead of guessing a keyword.
const examples = domains.slice(0, 4).map((domain) => domain.search);

function Page() {
  const backend = useBackend();
  const navigate = useNavigate();
  const session = useSession();
  const { showAdvisorPopover } = useAdvisor();

  const [attempt, setAttempt] = useState<number>(0);
  const [failed, setFailed] = useState<boolean>(false);
  const [latestServices, setLatestServices] = useState<Service[]>();
  const [popularServices, setPopularServices] = useState<Service[]>();
  const [problems, setProblems] = useState<CommunityPost[]>();

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("query") ?? "").trim();
    if (query) navigate({ to: "/search", search: { query } });
  }

  useEffect(() => {
    let active = true;
    setFailed(false);
    Promise.all([backend.service.popularServices(), backend.service.latestServices()])
      .then(([popular, latest]) => {
        if (!active) return;
        setPopularServices(popular);
        setLatestServices(latest);
      })
      .catch((error) => {
        console.error(error);
        if (active) setFailed(true);
      });
    backend.community
      .problemPosts()
      .then((posts) => {
        if (active) setProblems(posts.slice(0, 3));
      })
      .catch((error) => {
        console.error(error);
        if (active) setProblems([]);
      });
    return () => {
      active = false;
    };
  }, [attempt, backend.community, backend.service]);

  return (
    <PageShell>
      {session.user && !session.user.location && (
        <div className={"flex flex-wrap items-center justify-between gap-3 border-b bg-accent px-4 py-3 sm:px-6"}>
          <p className={"text-sm text-accent-foreground"}>Add your name and location to finish your profile.</p>
          <Button size={"sm"} asChild>
            <Link to="/onboarding">Finish Profile</Link>
          </Button>
        </div>
      )}

      <div className={"grid border-b lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_30rem]"}>
        <section className={"px-4 py-10 sm:px-6 sm:py-14 lg:py-20 xl:pr-16"}>
          <h1
            className={
              "max-w-3xl text-4xl leading-[1.05] font-bold tracking-[-0.035em] text-balance sm:text-5xl xl:text-6xl"
            }
          >
            What does your business need help with?
          </h1>
          <p className={"mt-4 max-w-xl text-base text-pretty text-muted-foreground sm:text-lg"}>
            Describe the problem in your own words and find AI and software services that fit.
          </p>

          <form
            className={"mt-8 flex max-w-2xl gap-2 max-sm:flex-col"}
            aria-label={"Find a Service"}
            role={"search"}
            onSubmit={handleSearch}
          >
            <div className={"relative flex-1"}>
              <SearchIcon
                aria-hidden={"true"}
                className={"absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"}
              />
              <input
                aria-label={"Describe What You Need"}
                className={
                  "h-13 w-full rounded-lg border border-input bg-background pr-4 pl-12 text-base transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
                }
                name={"query"}
                placeholder={"Answer customers faster…"}
                type={"search"}
              />
            </div>
            <Button className={"h-13 px-7 text-base"} type={"submit"}>
              Search
            </Button>
          </form>

          <ul className={"mt-4 flex max-w-2xl flex-wrap gap-x-5 text-sm"}>
            {examples.map((example) => (
              <li key={example}>
                <Link
                  className={
                    "inline-flex min-h-9 items-center text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground pointer-coarse:min-h-11"
                  }
                  to="/search"
                  search={{ query: example }}
                >
                  {example.replace(/\.$/, "")}
                </Link>
              </li>
            ))}
          </ul>

          <p className={"mt-6 text-sm text-muted-foreground"}>
            Not sure where to start?{" "}
            <button
              type={"button"}
              className={"font-medium text-primary underline-offset-4 hover:underline"}
              onClick={showAdvisorPopover}
            >
              Ask the Advisor
            </button>
          </p>
        </section>

        <section
          aria-labelledby={"problems-title"}
          className={"flex flex-col border-t px-4 py-6 sm:px-6 lg:border-t-0 lg:border-l lg:py-8"}
        >
          <h2 id={"problems-title"} className={"text-lg font-semibold tracking-tight"}>
            Problems Waiting for a Solution
          </h2>
          <p className={"mt-0.5 text-sm text-muted-foreground"}>Posted by people in the community.</p>

          <ul className={"mt-3 divide-y"}>
            {!problems &&
              Array.from({ length: 3 }, (_, index) => (
                <li key={index} className={"py-4"}>
                  <Skeleton className={"h-10 w-full"} />
                </li>
              ))}
            {problems?.length === 0 && (
              <li className={"py-4 text-sm text-muted-foreground"}>There are no open problems right now.</li>
            )}
            {problems?.map((problem) => (
              <li key={problem.id}>
                <Link className={"group block py-4"} to="/community/$id" params={{ id: problem.id }}>
                  <span className={"font-medium text-pretty group-hover:underline"}>{problem.title}</span>
                  <span className={"mt-1 block text-sm text-muted-foreground"}>
                    {[
                      problem.user.fullName,
                      problem.budget ? `budget ${formatAmount(problem.budget * 100, "usd")}` : undefined,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className={"mt-auto flex flex-wrap gap-2 pt-4"}>
            <Button variant={"outline"} asChild>
              <Link to="/community/problems">See All Problems</Link>
            </Button>
            <Button variant={"outline"} asChild>
              <Link to="/manage/organization/services">Publish a Service</Link>
            </Button>
          </div>
        </section>
      </div>

      {failed ? (
        <Empty title={"Services could not load"} description={"Check your connection, then try again."}>
          <Button variant={"outline"} onClick={() => setAttempt((current) => current + 1)}>
            Try Again
          </Button>
        </Empty>
      ) : (
        <>
          <ServiceShelf href={"/market/popular"} services={popularServices} title={"Popular Services"} />
          <ServiceShelf href={"/market/latest"} services={latestServices} title={"New Services"} />
        </>
      )}

      <nav aria-label={"More to Explore"} className={"grid border-t sm:grid-cols-2"}>
        <ExploreLink
          description={"Ask a question, share what you learned, or post a problem."}
          href={"/community"}
          title={"Join the Community"}
        />
        <ExploreLink
          className={"max-sm:border-t sm:border-l"}
          description={"Read guides and look through business grants."}
          href={"/resources"}
          title={"Find Grants and Guides"}
        />
      </nav>
    </PageShell>
  );
}

function ServiceShelf(props: { href: string; services?: Service[]; title: string }) {
  return (
    <Section
      title={props.title}
      action={
        <Button variant={"ghost"} className={"-mr-3"} asChild>
          <PathLink href={props.href} aria-label={`See all ${props.title.toLowerCase()}`}>
            See All
          </PathLink>
        </Button>
      }
    >
      {!props.services ? (
        <ServiceGridSkeleton />
      ) : props.services.length > 0 ? (
        <ServiceGrid preview services={props.services} />
      ) : (
        <Empty className={"py-8"} title={"No services here yet"} />
      )}
    </Section>
  );
}

function ExploreLink(props: { className?: string; description: string; href: string; title: string }) {
  return (
    <PathLink
      className={`px-4 py-6 transition-colors hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset sm:px-6 ${props.className ?? ""}`}
      href={props.href}
    >
      <span className={"text-lg font-semibold tracking-tight"}>{props.title}</span>
      <span className={"mt-1 block text-sm text-muted-foreground"}>{props.description}</span>
    </PathLink>
  );
}
