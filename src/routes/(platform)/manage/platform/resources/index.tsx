import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { useStateUrl } from "#/hooks/use-state-url";
import { pageHead } from "#/lib/seo";
import DeleteDialog, {
  type DeleteTarget,
} from "#/routes/(platform)/manage/platform/resources/-components/delete-dialog";
import ResourceTable from "#/routes/(platform)/manage/platform/resources/-components/resource-table";

export const Route = createFileRoute("/(platform)/manage/platform/resources/")({
  component: Page,
  head: () => pageHead("Manage Resources"),
});

function Page() {
  const { resources } = useBackend();
  const [tab, setTab] = useStateUrl("tab", "grants");
  const [target, setTarget] = useState<DeleteTarget>();

  const load = useCallback(async () => {
    const [grants, documentation] = await Promise.all([resources.getGrants(), resources.getDocumentation()]);
    return { documentation, grants };
  }, [resources]);
  const { data, failed, reload } = useRequest(load);

  const handleDelete = async ({ item, type }: DeleteTarget) => {
    try {
      if (type === "grant") await resources.deleteGrant(item.id);
      else await resources.deleteDocumentation(item.id);
      toast.success(type === "grant" ? "Grant deleted." : "Document deleted.");
      setTarget(undefined);
      reload();
    } catch (error) {
      console.error("Failed to delete the resource.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't delete it.");
    }
  };

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Manage Resources</PageTitle>
          <PageDescription>Grants and documents that everyone can read under Resources.</PageDescription>
        </PageHeading>
      </PageHeader>
      {failed ? (
        <Empty title={"We couldn't load the resources."}>
          <Button variant={"outline"} onClick={reload}>
            Try Again
          </Button>
        </Empty>
      ) : (
        <Tabs className={"gap-0"} value={tab} onValueChange={setTab}>
          <TabsList variant={"line"}>
            <TabsTrigger value={"grants"}>Grants</TabsTrigger>
            <TabsTrigger value={"documentation"}>Documentation</TabsTrigger>
          </TabsList>
          <TabsContent value={"grants"}>
            <ResourceTable
              items={data?.grants.map((grant) => ({ ...grant, note: grant.provider }))}
              noun={"Grant"}
              path={"/manage/platform/resources/grants"}
              onDelete={(item) => setTarget({ item, type: "grant" })}
            />
          </TabsContent>
          <TabsContent value={"documentation"}>
            <ResourceTable
              items={data?.documentation}
              noun={"Document"}
              path={"/manage/platform/resources/documentation"}
              onDelete={(item) => setTarget({ item, type: "documentation" })}
            />
          </TabsContent>
        </Tabs>
      )}
      {target && <DeleteDialog target={target} onCancel={() => setTarget(undefined)} onConfirm={handleDelete} />}
    </PageShell>
  );
}
