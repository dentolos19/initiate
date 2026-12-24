import { createFileRoute, Link } from "@tanstack/react-router";
import { EyeIcon, PlusIcon, SearchIcon, TrashIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { usePrompt } from "#/components/providers/prompt";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Input } from "#/components/ui/input";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import StatusBadge from "#/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableMessage,
  TableRow,
  TableSkeleton,
} from "#/components/ui/table";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import type { Service } from "#/lib/client/schema";
import serviceStatus from "#/lib/options/service-status";
import serviceTypes from "#/lib/options/service-types";
import { pageHead } from "#/lib/seo";
import { getLabel } from "#/lib/utils";

export const Route = createFileRoute("/(platform)/manage/organization/services/")({
  component: Page,
  head: () => pageHead("Your Services"),
});

function Page() {
  const backend = useBackend();
  const { organization } = useSession();
  const { confirm } = usePrompt();
  const [search, setSearch] = useState("");
  const organizationId = organization?.id;

  const load = useCallback(
    () => backend.organization.getOrganizationServices(organizationId ?? "current"),
    [backend.organization, organizationId],
  );
  const services = useRequest(load);

  const handleDelete = async (service: Service) => {
    if (!(await confirm(`“${service.name}” leaves the market. This cannot be undone.`, "Delete Service?", "Delete"))) {
      return;
    }
    try {
      await backend.service.deleteService(service.id);
      toast.success("Service deleted.");
    } catch (error) {
      console.error("Failed to delete the service.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't delete the service.");
    }
    services.reload();
  };

  const term = search.trim().toLowerCase();
  const matches = services.data?.filter((service) =>
    [
      service.name,
      service.tagline,
      getLabel(serviceTypes, service.type, ""),
      getLabel(serviceStatus, service.status, ""),
    ].some((value) => value?.toLowerCase().includes(term)),
  );

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Services</PageTitle>
          <PageDescription>What your organization offers on the market.</PageDescription>
        </PageHeading>
        <Button asChild>
          <Link to="/manage/organization/services/$id" params={{ id: "create" }}>
            <PlusIcon />
            Create Service
          </Link>
        </Button>
      </PageHeader>

      {!!services.data?.length && (
        <div className={"border-b px-4 py-3 sm:px-6"}>
          <div className={"relative max-w-md"}>
            <SearchIcon
              className={"pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"}
              aria-hidden={"true"}
            />
            <Input
              aria-label={"Search Services"}
              className={"pl-9"}
              placeholder={"Search services…"}
              type={"search"}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
      )}

      <Table className={"border-b"} stacked>
        <TableHeader>
          <TableRow>
            <TableHead>Service</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Default Plan</TableHead>
            <TableHead className={"text-right"}>Likes</TableHead>
            <TableHead className={"text-right"}>Orders</TableHead>
            <TableHead>
              <span className={"sr-only"}>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {services.loading && <TableSkeleton columns={7} />}
          {services.failed && (
            <TableMessage columns={7}>
              <Empty title={"We couldn't load your services."}>
                <Button variant={"outline"} onClick={services.reload}>
                  Try Again
                </Button>
              </Empty>
            </TableMessage>
          )}
          {services.data?.length === 0 && (
            <TableMessage columns={7}>
              <Empty
                description={"Describe what you offer, add a plan, and publish it when it's ready."}
                title={"No Services Yet"}
              >
                <Button asChild>
                  <Link to="/manage/organization/services/$id" params={{ id: "create" }}>
                    Create Service
                  </Link>
                </Button>
              </Empty>
            </TableMessage>
          )}
          {!!services.data?.length && matches?.length === 0 && (
            <TableMessage columns={7}>
              <Empty title={`No services match “${search.trim()}”`}>
                <Button variant={"outline"} onClick={() => setSearch("")}>
                  Clear Search
                </Button>
              </Empty>
            </TableMessage>
          )}
          {matches?.map((service) => (
            <TableRow key={service.id}>
              <TableCell className={"md:max-w-80"}>
                <Link
                  className={"font-medium hover:underline"}
                  to="/manage/organization/services/$id"
                  params={{ id: service.id }}
                >
                  {service.name}
                </Link>
                {service.tagline && <p className={"text-muted-foreground md:truncate"}>{service.tagline}</p>}
              </TableCell>
              <TableCell data-label={"Type"}>{getLabel(serviceTypes, service.type, "Unknown")}</TableCell>
              <TableCell data-label={"Status"}>
                <StatusBadge kind={"service"} status={service.status} />
              </TableCell>
              <TableCell data-label={"Default Plan"}>{service.plan?.name ?? "None"}</TableCell>
              <TableCell className={"tabular-nums md:text-right"} data-label={"Likes"}>
                {(service.likes ?? 0).toLocaleString("en-US")}
              </TableCell>
              <TableCell className={"tabular-nums md:text-right"} data-label={"Orders"}>
                {(service.orders ?? 0).toLocaleString("en-US")}
              </TableCell>
              <TableCell>
                <div className={"flex gap-2 max-md:mt-2 md:justify-end"}>
                  <Button asChild size={"sm"} variant={"outline"}>
                    <Link
                      aria-label={`View ${service.name} on the market`}
                      to="/services/$id"
                      params={{ id: service.id }}
                    >
                      <EyeIcon />
                      View
                    </Link>
                  </Button>
                  <Button
                    aria-label={`Delete ${service.name}`}
                    size={"sm"}
                    variant={"ghost"}
                    onClick={() => handleDelete(service)}
                  >
                    <TrashIcon />
                    Delete
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </PageShell>
  );
}
