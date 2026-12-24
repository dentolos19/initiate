import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import PathLink from "#/components/path-link";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageContent, PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import useBackend from "#/hooks/use-backend";
import useSearchParams from "#/hooks/use-search-params";
import { Service } from "#/lib/client/schema";
import domains from "#/lib/options/domains";
import { getLabel } from "#/lib/utils";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";

export const Route = createFileRoute("/(platform)/market/tags/$id/")({ component: Page });

function Page() {
  const backend = useBackend();
  const params = Route.useParams();
  const navigate = useNavigate();
  const searchParams = useSearchParams();

  const tagId = params.id as string;
  const tagData = domains.find((domain) => domain.value === tagId);
  const currentPage = parseInt(searchParams.get("page") || "1", 10);

  const [loading, setLoading] = useState<boolean>(true);
  const [services, setServices] = useState<Service[]>([]);
  const [hasMore, setHasMore] = useState<boolean>(false);

  const loadServices = useCallback(
    (page: number) => {
      if (!tagId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      backend.market
        .servicesByTag(tagId, page, 24) // Load 24 services per page for better grid layout
        .then((services) => {
          setServices(services);
          setHasMore(services.length === 24); // If we get exactly 24, there might be more
        })
        .catch((error) => {
          console.error(error);
          toast.error(error.message);
        })
        .finally(() => {
          setLoading(false);
        });
    },
    [backend.market, tagId],
  );

  function handlePageChange(newPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (newPage === 1) {
      params.delete("page");
    } else {
      params.set("page", newPage.toString());
    }
    navigate({ href: `/market/tags/${tagId}?${params.toString()}` });
  }

  useEffect(() => {
    loadServices(currentPage);
  }, [currentPage, loadServices]);

  const label =
    tagData?.label ||
    getLabel(domains, tagId, tagId.charAt(0).toUpperCase() + tagId.slice(1).replace(/-/g, " ")) ||
    "Category";

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>{label}</PageTitle>
          {tagData?.description && <PageDescription>{tagData.description}</PageDescription>}
        </PageHeading>
        <Button variant={"outline"} asChild>
          <Link to="/market">All Categories</Link>
        </Button>
      </PageHeader>
      <PageContent>
        <h2 className={"sr-only"}>Services</h2>
        {loading ? (
          <ServiceGridSkeleton count={8} />
        ) : services.length === 0 ? (
          <Empty
            title={currentPage > 1 ? "No more services" : "No services in this category yet"}
            description={currentPage > 1 ? undefined : "Try another category, or search for what you need."}
          >
            <Button variant={"outline"} asChild>
              <PathLink href={currentPage > 1 ? `/market/tags/${tagId}` : "/market"}>
                {currentPage > 1 ? "First Page" : "All Categories"}
              </PathLink>
            </Button>
          </Empty>
        ) : (
          <ServiceGrid hideSimilarityScore services={services} />
        )}

        {!loading && services.length > 0 && (currentPage > 1 || hasMore) && (
          <nav aria-label={"Pages"} className={"flex items-center justify-center gap-3 pt-6"}>
            <Button variant={"outline"} onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage <= 1}>
              Previous
            </Button>
            <span className={"text-sm text-muted-foreground"}>Page {currentPage}</span>
            <Button variant={"outline"} onClick={() => handlePageChange(currentPage + 1)} disabled={!hasMore}>
              Next
            </Button>
          </nav>
        )}
      </PageContent>
    </PageShell>
  );
}
