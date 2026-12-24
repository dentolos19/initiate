import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { type FormEvent, useState } from "react";

import { Button } from "#/components/ui/button";
import { FormSection } from "#/components/ui/form-section";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { authClient } from "#/lib/auth/auth";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/manage/(user)/organization/new/")({
  component: Page,
  head: () => pageHead("New Organization"),
});

function Page() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(undefined);

    const cleanName = name.trim();
    if (!cleanName) {
      setError("Enter a name.");
      setPending(false);
      return;
    }

    const result = await authClient.organization.create({ name: cleanName, slug: `org-${crypto.randomUUID()}` });
    if (result.error || !result.data) {
      setError(result.error?.message ?? "Could not create the organization.");
      setPending(false);
      return;
    }

    await authClient.organization.setActive({ organizationId: result.data.id });
    window.location.assign("/manage/organization");
  }

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Create an Organization</PageTitle>
          <PageDescription>Organizations list services, take orders, and answer problems.</PageDescription>
        </PageHeading>
      </PageHeader>
      <form onSubmit={submit}>
        <FormSection description={"You can add a logo, a description, and members next."} title={"Organization"}>
          <div className={"grid gap-2"}>
            <Label htmlFor="organization-name">Name</Label>
            <Input
              id="organization-name"
              autoComplete="organization"
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button className="self-start" disabled={pending} type="submit">
            {pending && <Loader2 className="animate-spin motion-reduce:animate-none" />}
            {pending ? "Creating…" : "Create Organization"}
          </Button>
        </FormSection>
      </form>
    </PageShell>
  );
}
