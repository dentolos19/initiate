import { createFileRoute } from "@tanstack/react-router";
import { ExternalLinkIcon } from "lucide-react";

import { Button } from "#/components/ui/button";
import { FormSection } from "#/components/ui/form-section";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/manage/platform/email/analytics/")({
  component: Page,
  head: () => pageHead("Email Analytics"),
});

function Page() {
  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Email Operations</PageTitle>
          <PageDescription>Delivery numbers, logs, and domain status live in Cloudflare.</PageDescription>
        </PageHeading>
        <Button asChild>
          <a href={"https://dash.cloudflare.com/?to=/:account/email"} rel={"noreferrer"} target={"_blank"}>
            Open Cloudflare Email
            <ExternalLinkIcon />
          </a>
        </Button>
      </PageHeader>
      <FormSection title={"Delivery"}>
        <p className={"text-sm leading-6 text-pretty"}>
          The app&apos;s Worker writes and sends each email itself, through the <code>EMAIL</code> binding.
        </p>
      </FormSection>
      <FormSection title={"Sending Domain"}>
        <p className={"text-sm leading-6 text-pretty"}>
          Cloudflare only delivers email from a domain that is enabled for sending. Check it there first when people
          report missing emails.
        </p>
      </FormSection>
    </PageShell>
  );
}
