import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

import PathLink from "#/components/path-link";
import { useAdvisor } from "#/components/providers/advisor";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import useBackend from "#/hooks/use-backend";
import type { CommunityPost } from "#/lib/client/community";
import type { Service } from "#/lib/client/schema";
import domains from "#/lib/options/domains";
import { homeHead } from "#/lib/seo";
import { formatAmount } from "#/lib/utils";
import ServiceChain from "#/routes/(platform)/(home)/-components/service-chain";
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
  const [problems, setProblems] = useState<CommunityPost[]>([]);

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
      .catch(console.error);
    return () => {
      active = false;
    };
  }, [attempt, backend.community, backend.service]);

  return (
    // Not a `PageShell`: the links at the end of the page reach its edge and keep clear of the advisor button themselves.
    <div>
      {session.user && !session.user.location && (
        <div className={"flex flex-wrap items-center justify-between gap-3 border-b bg-accent px-4 py-3 sm:px-6"}>
          <p className={"text-sm text-accent-foreground"}>Add your name and location to finish your profile.</p>
          <Button size={"sm"} asChild>
            <Link to="/onboarding">Finish Profile</Link>
          </Button>
        </div>
      )}

      <section
        aria-labelledby={"home-title"}
        className={
          "grid items-center gap-x-12 overflow-hidden bg-brand px-4 py-12 text-brand-foreground sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,48rem)_minmax(30rem,1fr)]"
        }
      >
        <div>
          <h1
            id={"home-title"}
            className={"max-w-2xl text-4xl leading-[1.08] font-bold tracking-[-0.03em] text-balance sm:text-5xl"}
          >
            What does your business need help with?
          </h1>
          <p className={"mt-4 max-w-lg text-pretty text-brand-foreground/80 sm:text-lg"}>
            Describe the problem in your own words and find AI and software services that fit.
          </p>

          <form
            className={
              "mt-8 flex items-center rounded-xl bg-brand-foreground p-1.5 text-brand focus-within:ring-[3px] focus-within:ring-ring"
            }
            aria-label={"Find a Service"}
            role={"search"}
            onSubmit={handleSearch}
          >
            <SearchIcon aria-hidden={"true"} className={"ml-3 size-5 shrink-0 max-sm:hidden"} />
            <input
              aria-label={"Describe What You Need"}
              className={
                "h-12 min-w-0 flex-1 bg-transparent px-3 text-base font-medium outline-none placeholder:font-normal placeholder:text-brand/65"
              }
              enterKeyHint={"search"}
              name={"query"}
              placeholder={"Answer customers faster…"}
              type={"search"}
            />
            <Button className={"h-12 px-5 text-base sm:px-7"} type={"submit"}>
              Search
            </Button>
          </form>

          <ul className={"mt-4 flex flex-wrap gap-x-5 text-sm"}>
            {examples.map((example) => (
              <li key={example}>
                <Link
                  className={
                    "inline-flex min-h-9 items-center text-brand-foreground/80 underline decoration-brand-foreground/35 underline-offset-4 transition-colors hover:text-brand-foreground hover:decoration-brand-foreground pointer-coarse:min-h-11"
                  }
                  to="/search"
                  search={{ query: example }}
                >
                  {example.replace(/\.$/, "")}
                </Link>
              </li>
            ))}
          </ul>

          <p className={"mt-5 text-sm text-brand-foreground/80"}>
            Not sure where to start?{" "}
            <button
              type={"button"}
              className={"font-semibold text-brand-foreground underline-offset-4 hover:underline"}
              onClick={showAdvisorPopover}
            >
              Ask the Advisor
            </button>
          </p>
        </div>

        <ServiceChain services={popularServices} />
      </section>

      {failed ? (
        <Empty
          className={"border-b"}
          title={"Services could not load"}
          description={"Check your connection, then try again."}
        >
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

      {problems.length > 0 && (
        <Section
          title={"Open Problems"}
          action={
            <Button variant={"ghost"} className={"-mr-3"} asChild>
              <Link to="/community/problems" aria-label={"See all problems"}>
                See All
              </Link>
            </Button>
          }
        >
          <ul className={"grid gap-x-8 gap-y-4 md:grid-cols-3"}>
            {problems.map((problem) => (
              <li key={problem.id}>
                <Link className={"group block"} to="/community/$id" params={{ id: problem.id }}>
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
        </Section>
      )}

      <nav aria-label={"More to Explore"} className={"grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-4"}>
        <ExploreLink
          description={"Ask a question, share what you learned, or post a problem."}
          href={"/community"}
          title={"Join the Community"}
        />
        <ExploreLink
          description={"Read what people want solved, and send a proposal."}
          href={"/community/problems"}
          title={"Solve a Problem"}
        />
        <ExploreLink
          description={"List what you build, so businesses can find it."}
          href={"/manage/organization/services"}
          title={"Publish a Service"}
        />
        {/* The advisor button floats over the end of this link. */}
        <ExploreLink
          className={"pr-24 sm:pr-24"}
          description={"Read guides and look through business grants."}
          href={"/resources"}
          title={"Find Grants and Guides"}
        />
      </nav>

      <footer
        className={
          "flex flex-wrap items-center gap-x-6 border-t py-3 pr-24 pl-4 text-sm text-muted-foreground sm:pl-6 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:underline-offset-4 [&_a]:hover:text-foreground [&_a]:hover:underline"
        }
      >
        <span>© {new Date().getFullYear()} Dennise Catolos</span>
        <a href="https://dennise.me/privacy">Privacy Policy</a>
        <a href="https://dennise.me/terms">Terms of Service</a>
      </footer>
    </div>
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
      className={`bg-background px-4 py-8 transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset sm:px-6 ${props.className ?? ""}`}
      href={props.href}
    >
      <span className={"text-lg font-semibold tracking-tight"}>{props.title}</span>
      <span className={"mt-1 block text-sm text-muted-foreground"}>{props.description}</span>
    </PathLink>
  );
}
