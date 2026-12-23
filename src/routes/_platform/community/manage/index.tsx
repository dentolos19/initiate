import { createFileRoute } from "@tanstack/react-router";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageHeader, PageShell, PageTitle } from "#/components/ui/page";
import Link from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";

export const Route = createFileRoute("/_platform/community/manage/")({ component: Page });

function Page() {
  const { user } = useSession();

  return (
    <PageShell>
      <PageHeader>
        <PageTitle>Your Posts</PageTitle>
      </PageHeader>
      <Empty title={"This page is coming soon"} description={"Until then, your profile lists everything you post."}>
        {user && (
          <Button variant={"outline"} asChild>
            <Link href={`/users/${user.id}`}>View Profile</Link>
          </Button>
        )}
      </Empty>
    </PageShell>
  );
}
