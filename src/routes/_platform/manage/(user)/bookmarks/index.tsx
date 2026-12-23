import { createFileRoute } from "@tanstack/react-router";

import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import LikesTab from "#/routes/_platform/manage/(user)/bookmarks/-components/likes-tab";

export const Route = createFileRoute("/_platform/manage/(user)/bookmarks/")({ component: Page });

function Page() {
  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Bookmarks</PageTitle>
          <PageDescription>Services you liked.</PageDescription>
        </PageHeading>
      </PageHeader>
      <Tabs className={"gap-0"} defaultValue={"likes"}>
        <TabsList className={"w-full rounded-none border-b bg-sidebar"}>
          <TabsTrigger value={"likes"}>Liked Services</TabsTrigger>
          <TabsTrigger value={"reviews"} disabled>
            My Reviews (Coming Soon)
          </TabsTrigger>
        </TabsList>
        <TabsContent value={"likes"}>
          <LikesTab />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
