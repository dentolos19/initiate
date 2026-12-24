import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import Markdown from "react-markdown";

import { useAdvisor } from "#/components/providers/advisor";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import ImageWrapper from "#/components/ui/image-wrapper";
import { PageContent, PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/hooks/use-backend";
import useSearchParams from "#/hooks/use-search-params";
import type { Organization, Service, User } from "#/lib/client/schema";
import { pageHead } from "#/lib/seo";
import OrganizationCard from "#/routes/(platform)/-components/organization-card";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";
import UserCard from "#/routes/(platform)/-components/user-card";

export const Route = createFileRoute("/(platform)/search/")({ component: Page, head: () => pageHead("Search") });

const tabs = ["services", "organizations", "users"] as const;

type Results = { organizations: Organization[]; services: Service[]; users: User[] };

function Page() {
  const backend = useBackend();
  const navigate = useNavigate();
  const searchParams = useSearchParams();
  const { askAdvisor } = useAdvisor();

  const query = searchParams.get("query")?.trim() ?? "";

  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<{ [Key in keyof Results]?: Results[Key] | "error" }>({});
  const [suggestion, setSuggestion] = useState<Service>();

  // Without a choice in the link, open the first kind of result that has something to show.
  const settled = tabs.every((key) => results[key]);
  const tab =
    tabs.find((key) => key === searchParams.get("tab")) ??
    (settled ? tabs.find((key) => results[key] === "error" || results[key]?.length) : undefined) ??
    "services";
  const nothing = tabs.every((key) => results[key] !== "error" && results[key]?.length === 0);

  function setTab(value: string) {
    const next = new URLSearchParams(searchParams);
    next.set("tab", value);
    navigate({ href: `/search?${next}`, replace: true });
  }

  useEffect(() => {
    setResults({});
    if (!query) return;
    let active = true;

    function load<Key extends keyof Results>(key: Key, request: Promise<Results[Key]>) {
      request
        .catch((error) => {
          console.error(error);
          return "error" as const;
        })
        .then((loaded) => {
          if (active) setResults((current) => ({ ...current, [key]: loaded }));
        });
    }

    load("services", backend.service.searchServices(query));
    load("organizations", backend.organization.searchOrganizations(query));
    load("users", backend.user.searchUsers(query));
    return () => {
      active = false;
    };
  }, [attempt, backend.organization, backend.service, backend.user, query]);

  useEffect(() => {
    setSuggestion(undefined);
    if (!query) return;
    let active = true;
    // Most searches have no close match, so a missing suggestion is not an error.
    backend.market
      .curateServices(query)
      .then((service) => {
        if (active) setSuggestion(service);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [backend.market, query]);

  if (!query) {
    return (
      <Empty
        page
        icon={SearchIcon}
        title={"Search Initiate"}
        description={"Use the search bar above. You can describe a problem in your own words."}
      >
        <Button variant={"outline"} asChild>
          <Link to="/market">Browse the Market</Link>
        </Button>
      </Empty>
    );
  }

  function count(key: keyof Results) {
    const items = results[key];
    return Array.isArray(items) ? <span className={"text-xs text-muted-foreground"}>{items.length}</span> : null;
  }

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle className={"break-words"}>{query}</PageTitle>
          <PageDescription>Search results</PageDescription>
        </PageHeading>
      </PageHeader>

      {suggestion && (
        <section aria-labelledby={"suggestion-title"} className={"border-b bg-accent/40 px-4 py-5 sm:px-6"}>
          <div className={"flex gap-4 max-md:flex-col md:items-center"}>
            <ImageWrapper
              className={"size-18 shrink-0 rounded-lg border sm:size-24"}
              src={suggestion.imageUrl}
              alt={suggestion.name}
            />
            <div className={"min-w-0 flex-1"}>
              <p className={"text-sm text-muted-foreground"}>Suggested by the AI Advisor</p>
              <h2 id={"suggestion-title"} className={"mt-0.5 text-lg font-semibold"}>
                {suggestion.name}
              </h2>
              <div className={"prose prose-sm mt-1 max-w-prose dark:prose-invert"}>
                <Markdown>{suggestion.summary ?? suggestion.tagline ?? ""}</Markdown>
              </div>
            </div>
            <div className={"flex shrink-0 flex-wrap gap-2"}>
              <Button
                variant={"outline"}
                onClick={() => askAdvisor(`Can you help me understand more about the service "${suggestion.name}"?`)}
              >
                Ask About It
              </Button>
              <Button asChild>
                <Link to="/services/$id" params={{ id: suggestion.id }}>
                  View Service
                </Link>
              </Button>
            </div>
          </div>
        </section>
      )}

      {nothing ? (
        <Empty
          description={"Tell the Advisor more about it, or post the problem so providers can come to you."}
          icon={SearchIcon}
          title={"Nothing matches yet"}
        >
          <Button onClick={() => askAdvisor(query)}>Ask the Advisor</Button>
          <Button variant={"outline"} asChild>
            <Link to="/community/manage/$id" params={{ id: "new" }} search={{ type: "problem" }}>
              Post a Problem
            </Link>
          </Button>
          <Button variant={"ghost"} asChild>
            <Link to="/market">Browse the Market</Link>
          </Button>
        </Empty>
      ) : (
        <Tabs className={"gap-0"} value={tab} onValueChange={setTab}>
          <TabsList variant={"line"} aria-label={"Result Type"}>
            <TabsTrigger value={"services"}>Services {count("services")}</TabsTrigger>
            <TabsTrigger value={"organizations"}>Organizations {count("organizations")}</TabsTrigger>
            <TabsTrigger value={"users"}>People {count("users")}</TabsTrigger>
          </TabsList>

          <PageContent>
            <TabsContent value={"services"}>
              <ResultList
                empty={"No services match your search"}
                items={results.services}
                onRetry={() => setAttempt((value) => value + 1)}
                render={(services) => <ServiceGrid services={services} />}
              />
            </TabsContent>
            <TabsContent value={"organizations"}>
              <ResultList
                empty={"No organizations match your search"}
                items={results.organizations}
                onRetry={() => setAttempt((value) => value + 1)}
                render={(organizations) => (
                  <div className={"grid gap-3 sm:grid-cols-2 xl:grid-cols-3"}>
                    {organizations.map((organization) => (
                      <OrganizationCard key={organization.id} data={organization} />
                    ))}
                  </div>
                )}
              />
            </TabsContent>
            <TabsContent value={"users"}>
              <ResultList
                empty={"No people match your search"}
                items={results.users}
                onRetry={() => setAttempt((value) => value + 1)}
                render={(users) => (
                  <div className={"grid gap-3 sm:grid-cols-2 xl:grid-cols-3"}>
                    {users.map((user) => (
                      <UserCard key={user.id} data={user} />
                    ))}
                  </div>
                )}
              />
            </TabsContent>
          </PageContent>
        </Tabs>
      )}
    </PageShell>
  );
}

function ResultList<T>(props: {
  empty: string;
  items?: T[] | "error";
  onRetry: () => void;
  render: (items: T[]) => ReactNode;
}) {
  if (!props.items) return <ServiceGridSkeleton />;
  if (props.items === "error") {
    return (
      <Empty title={"This search did not work"} description={"Wait a moment, then try again."}>
        <Button variant={"outline"} onClick={props.onRetry}>
          Try Again
        </Button>
      </Empty>
    );
  }
  if (props.items.length === 0) {
    return (
      <Empty title={props.empty} description={"Try fewer words, or describe the problem instead."}>
        <Button variant={"outline"} asChild>
          <Link to="/market">Browse the Market</Link>
        </Button>
      </Empty>
    );
  }
  return props.render(props.items);
}
