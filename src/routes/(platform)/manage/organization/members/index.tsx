import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import { useSession } from "#/components/providers/session";
import { Avatar, AvatarFallback, AvatarImage } from "#/components/ui/avatar";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Skeleton } from "#/components/ui/skeleton";
import { useRequest } from "#/hooks/use-request";
import { authClient } from "#/lib/auth/auth";
import { pageHead } from "#/lib/seo";

type Member = {
  id: string;
  role: string;
  user: { email: string; id: string; image?: string | null; name: string };
};

const roles: Record<string, string> = { admin: "Admin", member: "Member", owner: "Owner" };

export const Route = createFileRoute("/(platform)/manage/organization/members/")({
  component: Page,
  head: () => pageHead("Members"),
});

function Page() {
  const { organization } = useSession();
  const organizationId = organization?.id;

  const load = useCallback(async () => {
    const result = await authClient.organization.listMembers({
      query: { limit: 100, organizationId, sortBy: "createdAt", sortDirection: "asc" },
    });
    if (result.error) throw new Error(result.error.message ?? "We couldn't load the members.");
    return (result.data?.members ?? []) as Member[];
  }, [organizationId]);
  const members = useRequest(load);

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Members</PageTitle>
          <PageDescription>People who can act for {organization?.name ?? "your organization"}.</PageDescription>
        </PageHeading>
      </PageHeader>

      {members.failed && (
        <Empty title={"We couldn't load the members."}>
          <Button variant={"outline"} onClick={members.reload}>
            Try Again
          </Button>
        </Empty>
      )}
      {members.data?.length === 0 && <Empty title={"No Members"} />}
      {members.loading && (
        <div className={"flex items-center gap-3 border-b px-4 py-3 sm:px-6"} aria-hidden={"true"}>
          <Skeleton className={"size-9 rounded-full"} />
          <Skeleton className={"h-4 w-48"} />
        </div>
      )}
      {!!members.data?.length && (
        <ul className={"divide-y border-b"}>
          {members.data.map((member) => (
            <li key={member.id} className={"flex min-w-0 items-center gap-3 px-4 py-3 sm:px-6"}>
              <Avatar className={"size-9"}>
                <AvatarImage src={member.user.image} alt={member.user.name} />
                <AvatarFallback>{member.user.name.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className={"min-w-0 flex-1"}>
                <p className={"truncate font-medium"}>{member.user.name}</p>
                <p className={"truncate text-sm text-muted-foreground"}>{member.user.email}</p>
              </div>
              <Badge variant={"outline"}>{roles[member.role] ?? member.role}</Badge>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
