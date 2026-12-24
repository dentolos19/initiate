import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Skeleton } from "#/components/ui/skeleton";
import { Switch } from "#/components/ui/switch";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import type { EmailPreferences } from "#/lib/client/email";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/manage/platform/email/")({
  component: Page,
  head: () => pageHead("Email"),
});

const types: { description: string; key: keyof EmailPreferences; required?: boolean; title: string }[] = [
  { description: "New articles and platform news.", key: "newsletters", title: "Newsletters" },
  { description: "Offers and campaigns.", key: "promos", title: "Promotional Emails" },
  { description: "When a new tool becomes available.", key: "newFeatures", title: "New Features" },
  { description: "Planned maintenance and downtime.", key: "maintenance", title: "Maintenance Notices" },
  {
    description: "Receipts and payment updates.",
    key: "paymentConfirm",
    required: true,
    title: "Payment Confirmations",
  },
  { description: "Changes to your services, plans, and orders.", key: "serviceUpdates", title: "Service Updates" },
  {
    description: "When someone reviews your organization or service.",
    key: "reviewReceived",
    title: "Reviews Received",
  },
  { description: "When someone responds to your review.", key: "reviewResponse", title: "Review Responses" },
];

function Page() {
  const { email } = useBackend();
  const [saving, setSaving] = useState(false);
  const preferences = useRequest(email.getEmailPreferences);

  const handleChange = async (key: keyof EmailPreferences, value: boolean) => {
    if (!preferences.data) return;
    setSaving(true);
    try {
      preferences.setData(await email.updateEmailPreferences({ ...preferences.data, [key]: value }));
    } catch (error) {
      console.error("Failed to save the email preferences.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't save your preferences.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Email Preferences</PageTitle>
          <PageDescription>Choose which emails Initiate sends you. Changes save on their own.</PageDescription>
        </PageHeading>
        <p className={"text-sm text-muted-foreground"} aria-live={"polite"}>
          {saving && "Saving…"}
        </p>
      </PageHeader>
      {preferences.failed ? (
        <Empty title={"We couldn't load your preferences."}>
          <Button variant={"outline"} onClick={preferences.reload}>
            Try Again
          </Button>
        </Empty>
      ) : (
        <ul className={"divide-y border-b"}>
          {types.map((type) => (
            <li key={type.key} className={"flex min-w-0 items-center gap-4 px-4 py-4 sm:px-6"}>
              <div className={"min-w-0 flex-1"}>
                <div className={"flex flex-wrap items-center gap-2"}>
                  <h2 className={"font-medium"}>{type.title}</h2>
                  {type.required && <Badge variant={"secondary"}>Always On</Badge>}
                </div>
                <p className={"mt-0.5 text-sm text-pretty text-muted-foreground"}>{type.description}</p>
              </div>
              {preferences.data ? (
                <Switch
                  aria-label={type.title}
                  checked={preferences.data[type.key]}
                  disabled={type.required || saving}
                  onCheckedChange={(value) => handleChange(type.key, value)}
                />
              ) : (
                <Skeleton className={"h-5 w-9 rounded-full"} />
              )}
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
