import { SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";

import Loading from "#/components/loading";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Input } from "#/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import useBackend from "#/lib/backend/client";
import { ResourceGrant } from "#/lib/backend/schema";
import { formatCount } from "#/lib/utils";
import GrantCard from "#/routes/_platform/resources/-components/grant-card";

export default function GrantsTab() {
  const backend = useBackend();
  const [grants, setGrants] = useState<ResourceGrant[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");

  // Get unique locations for filter
  const uniqueLocations = [...new Set(grants.map((g) => g.location).filter(Boolean))].sort();

  useEffect(() => {
    const fetchGrants = async () => {
      try {
        const data = await backend.resources.getGrants();
        setGrants(data);
      } catch (error) {
        console.error("Failed to fetch grants:", error);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };

    fetchGrants();
  }, [backend.resources]);

  const query = searchQuery.trim().toLowerCase();
  const filteredGrants = grants.filter(
    (grant) =>
      (locationFilter === "all" || grant.location === locationFilter) &&
      (!query ||
        [grant.name, grant.provider, grant.description, grant.location, grant.grant].some((text) =>
          text?.toLowerCase().includes(query),
        )),
  );

  const clearFilters = () => {
    setSearchQuery("");
    setLocationFilter("all");
  };

  const hasActiveFilters = !!query || locationFilter !== "all";

  if (loading) return <Loading />;

  if (failed) {
    return <Empty title={"Grants could not load"} description={"Check your connection, then refresh the page."} />;
  }

  if (grants.length === 0) return <Empty title={"No grants yet"} />;

  return (
    <>
      <div className={"flex flex-wrap items-center gap-2 border-b px-4 py-3 sm:px-6"}>
        <div className={"relative flex-1 max-sm:basis-full sm:max-w-sm"}>
          <SearchIcon
            aria-hidden={"true"}
            className={"absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"}
          />
          <Input
            aria-label={"Search Grants"}
            className={"pl-9"}
            placeholder={"Search grants…"}
            type={"search"}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
        <Select value={locationFilter} onValueChange={setLocationFilter}>
          <SelectTrigger aria-label={"Location"} className={"w-44 max-sm:flex-1"}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={"all"}>All Locations</SelectItem>
            {uniqueLocations.map((location) => (
              <SelectItem key={location} value={location!}>
                {location}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasActiveFilters && (
          <Button variant={"ghost"} onClick={clearFilters}>
            Clear
          </Button>
        )}
        <p className={"text-sm text-muted-foreground sm:ml-auto"} aria-live={"polite"}>
          {formatCount(filteredGrants.length, "grant")}
        </p>
      </div>

      {filteredGrants.length > 0 ? (
        <ul className={"divide-y"}>
          {filteredGrants.map((grant) => (
            <GrantCard key={grant.id} grant={grant} />
          ))}
        </ul>
      ) : (
        <Empty title={"No grants match your search"}>
          <Button variant={"outline"} onClick={clearFilters}>
            Clear Filters
          </Button>
        </Empty>
      )}
    </>
  );
}
