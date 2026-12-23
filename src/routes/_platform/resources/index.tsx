import { createFileRoute } from "@tanstack/react-router";

import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import DocumentationTab from "#/routes/_platform/resources/-components/documentation-tab";
import GrantsTab from "#/routes/_platform/resources/-components/grants-tab";

export const Route = createFileRoute("/_platform/resources/")({ component: Page });

function Page() {
  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Resources</PageTitle>
          <PageDescription>
            Business grants and short guides. Check the details with the provider before you apply.
          </PageDescription>
        </PageHeading>
      </PageHeader>
      <Tabs className={"gap-0"} defaultValue={"grants"}>
        <TabsList variant={"line"} aria-label={"Resource Type"}>
          <TabsTrigger value={"grants"}>Grants</TabsTrigger>
          <TabsTrigger value={"documentation"}>Guides</TabsTrigger>
        </TabsList>
        <TabsContent value={"grants"}>
          <GrantsTab />
        </TabsContent>
        <TabsContent value={"documentation"}>
          <DocumentationTab />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
