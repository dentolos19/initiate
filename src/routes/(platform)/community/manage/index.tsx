import { createFileRoute, Link } from "@tanstack/react-router";

import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageHeader, PageShell, PageTitle } from "#/components/ui/page";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/community/manage/")({
  component: Page,
  head: () => pageHead("Manage Posts"),
});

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
            <Link to="/users/$id" params={{ id: user.id }}>
              View Profile
            </Link>
          </Button>
        )}
      </Empty>
    </PageShell>
  );
}
