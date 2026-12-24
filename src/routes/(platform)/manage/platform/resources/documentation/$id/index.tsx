import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useCallback, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { FormActions, FormSection } from "#/components/ui/form-section";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { RichEditor } from "#/components/ui/rich-editor";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import type { ResourceDocumentation } from "#/lib/client/schema";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/manage/platform/resources/documentation/$id/")({
  component: Page,
  head: () => pageHead("Edit Guide"),
});

function Page() {
  const { resources } = useBackend();
  const { id } = Route.useParams();
  const load = useCallback(
    async () => (id === "new" ? null : (await resources.getDocumentation()).find((item) => item.id === id)),
    [id, resources],
  );
  const { data, loading } = useRequest(load);

  if (loading && id !== "new") return <Loading />;
  if (!data && id !== "new") {
    return (
      <Empty description={"It may have been deleted, or the link may be wrong."} page title={"Document not found"}>
        <Button asChild>
          <Link to="/manage/platform/resources" search={{ tab: "documentation" }}>
            All Documents
          </Link>
        </Button>
      </Empty>
    );
  }
  return <Editor key={id} document={data ?? undefined} />;
}

function Editor({ document }: { document?: ResourceDocumentation }) {
  const { resources } = useBackend();
  const navigate = useNavigate();
  const [description, setDescription] = useState(document?.description ?? "");
  const [name, setName] = useState(document?.name ?? "");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      // The API asks for this word so that a stray request can't change a public page.
      const data = { confirmation: "confirm" as const, description, name: name.trim() };
      if (document) await resources.updateDocumentation(document.id, data);
      else await resources.createDocumentation(data);
      toast.success(document ? "Document saved." : "Document published.");
      navigate({ to: "/manage/platform/resources", search: { tab: "documentation" } });
    } catch (error) {
      console.error("Failed to save the document.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't save the document.");
      setSaving(false);
    }
  };

  return (
    <PageShell>
      <form onSubmit={handleSubmit}>
        <PageHeader>
          <PageHeading>
            <PageTitle>{document ? "Edit Document" : "Add Document"}</PageTitle>
            <PageDescription>Everyone can read this under Resources.</PageDescription>
          </PageHeading>
        </PageHeader>
        <FormSection title={"Document"}>
          <div className={"grid gap-2"}>
            <Label htmlFor={"name"}>Name</Label>
            <Input
              disabled={saving}
              id={"name"}
              maxLength={300}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className={"grid gap-2"}>
            <Label>Content</Label>
            <RichEditor disabled={saving} label={"Content"} value={description} onValueChange={setDescription} />
          </div>
        </FormSection>
        <FormActions>
          <Button disabled={saving || !name.trim()} type={"submit"}>
            {document ? "Save Document" : "Publish Document"}
          </Button>
          <Button asChild variant={"ghost"}>
            <Link to="/manage/platform/resources" search={{ tab: "documentation" }}>
              Cancel
            </Link>
          </Button>
        </FormActions>
      </form>
    </PageShell>
  );
}
