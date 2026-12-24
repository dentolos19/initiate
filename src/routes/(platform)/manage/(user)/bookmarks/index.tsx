import { createFileRoute } from "@tanstack/react-router";

import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { pageHead } from "#/lib/seo";
import LikesTab from "#/routes/(platform)/manage/(user)/bookmarks/-components/likes-tab";

export const Route = createFileRoute("/(platform)/manage/(user)/bookmarks/")({
  component: Page,
  head: () => pageHead("Bookmarks"),
});

function Page() {
  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Bookmarks</PageTitle>
          <PageDescription>Services you saved to come back to.</PageDescription>
        </PageHeading>
      </PageHeader>
      <Tabs className={"gap-0"} defaultValue={"likes"}>
        <TabsList variant={"line"}>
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
