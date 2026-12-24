import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import { FormSection } from "#/components/ui/form-section";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import useBackend from "#/hooks/use-backend";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/manage/platform/development/")({
  component: Page,
  head: () => pageHead("Development"),
});

function Page() {
  const backend = useBackend();
  const [starting, setStarting] = useState(false);

  const handleSynchronize = async () => {
    setStarting(true);
    try {
      await backend.admin.synchronizePlatform();
      toast.success("Synchronization started.");
    } catch (error) {
      console.error("Failed to start the synchronization.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't start the synchronization.");
    } finally {
      setStarting(false);
    }
  };

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Developer Controls</PageTitle>
          <PageDescription>Maintenance for the whole platform.</PageDescription>
        </PageHeading>
      </PageHeader>
      <FormSection
        description={"Rebuilds the search index from the database. It runs in the background."}
        title={"Synchronize Search"}
      >
        <Button className={"self-start"} disabled={starting} onClick={handleSynchronize}>
          Synchronize Platform
        </Button>
      </FormSection>
    </PageShell>
  );
}
