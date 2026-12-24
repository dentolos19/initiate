import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import PathLink from "#/components/path-link";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import useBackend from "#/hooks/use-backend";
import type { Service } from "#/lib/client/schema";
import domains from "#/lib/options/domains";
import { publicHead } from "#/lib/seo";
import Section from "#/routes/(platform)/-components/section";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";

export const Route = createFileRoute("/(platform)/market/")({
  component: Page,
  head: () =>
    publicHead(
      "/market",
      "Market",
      "AI and software services from the people who build them, sorted by what they help with.",
    ),
});

const shelves = [
  {
    description: "Based on the interests in your profile.",
    href: "/market/featured",
    key: "relevant",
    title: "Recommended for You",
  },
  { description: undefined, href: "/market/popular", key: "popular", title: "Popular Services" },
  { description: undefined, href: "/market/latest", key: "latest", title: "New Services" },
] as const;

type Shelf = (typeof shelves)[number]["key"];

function Page() {
  const backend = useBackend();
  const { loading: sessionLoading, user } = useSession();

  // Recommendations come from the interests in a profile. Without them they only repeat the popular services.
  const hasInterests = !!user?.prompt;

  const [services, setServices] = useState<Partial<Record<Shelf, Service[]>>>({});

  useEffect(() => {
    if (sessionLoading) return;
    let active = true;
    const requests: [Shelf, Promise<Service[]>][] = [
      ["popular", backend.service.popularServices()],
      ["latest", backend.service.latestServices()],
    ];
    if (hasInterests) requests.push(["relevant", backend.service.relevantServices()]);

    for (const [shelf, request] of requests) {
      request
        .catch((error) => {
          console.error(error);
          return [];
        })
        .then((loaded) => {
          if (active) setServices((current) => ({ ...current, [shelf]: loaded }));
        });
    }
    return () => {
      active = false;
    };
  }, [backend.service, hasInterests, sessionLoading]);

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Market</PageTitle>
          <PageDescription>AI and software services from people who build them.</PageDescription>
        </PageHeading>
        <Button variant={"outline"} asChild>
          <Link to="/services/compare">Compare Services</Link>
        </Button>
      </PageHeader>

      <nav aria-label={"Categories"} className={"border-b"}>
        <ul
          className={
            "flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-3 sm:px-6 md:flex-wrap md:overflow-visible"
          }
        >
          {domains.map((domain) => (
            <li key={domain.value} className={"shrink-0"}>
              <Button className={"font-normal"} size={"sm"} variant={"outline"} asChild>
                <Link to="/market/tags/$id" params={{ id: domain.value }}>
                  <domain.icon className={"text-primary"} />
                  {domain.label}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      </nav>

      {shelves.map((shelf) => {
        const items = services[shelf.key];
        if (shelf.key === "relevant" && (!hasInterests || items?.length === 0)) return null;
        return (
          <Section
            key={shelf.key}
            title={shelf.title}
            description={shelf.description}
            action={
              <Button variant={"ghost"} className={"-mr-3"} asChild>
                <PathLink href={shelf.href} aria-label={`See all ${shelf.title.toLowerCase()}`}>
                  See All
                </PathLink>
              </Button>
            }
          >
            {!items ? (
              <ServiceGridSkeleton />
            ) : items.length > 0 ? (
              <ServiceGrid hideSimilarityScore preview services={items} />
            ) : (
              <Empty className={"py-8"} title={"No services here yet"} />
            )}
          </Section>
        );
      })}
    </PageShell>
  );
}
