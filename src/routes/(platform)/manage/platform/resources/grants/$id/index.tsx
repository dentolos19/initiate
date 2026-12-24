import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PlusIcon, XIcon } from "lucide-react";
import { type FormEvent, type ReactNode, useCallback, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { FormActions, FormSection } from "#/components/ui/form-section";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Textarea } from "#/components/ui/textarea";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import type { ResourceGrant } from "#/lib/client/schema";
import { pageHead } from "#/lib/seo";
import { toDateTimeInput } from "#/lib/utils";

export const Route = createFileRoute("/(platform)/manage/platform/resources/grants/$id/")({
  component: Page,
  head: () => pageHead("Edit Grant"),
});

function Page() {
  const { resources } = useBackend();
  const { id } = Route.useParams();
  const load = useCallback(
    async () => (id === "new" ? null : (await resources.getGrants()).find((item) => item.id === id)),
    [id, resources],
  );
  const { data, loading } = useRequest(load);

  if (loading && id !== "new") return <Loading />;
  if (!data && id !== "new") {
    return (
      <Empty description={"It may have been deleted, or the link may be wrong."} page title={"Grant not found"}>
        <Button asChild>
          <Link to="/manage/platform/resources">All Grants</Link>
        </Button>
      </Empty>
    );
  }
  return <Editor key={id} grant={data ?? undefined} />;
}

function Editor({ grant }: { grant?: ResourceGrant }) {
  const { resources } = useBackend();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [values, setValues] = useState({
    applyUrl: grant?.applyUrl ?? "",
    deadlineAt: toDateTimeInput(grant?.deadlineAt),
    description: grant?.description ?? "",
    grant: grant?.grant ?? "",
    location: grant?.location ?? "",
    name: grant?.name ?? "",
    provider: grant?.provider ?? "",
    providerEmail: grant?.providerEmail ?? "",
    providerPhone: grant?.providerPhone ?? "",
    websiteUrl: grant?.websiteUrl ?? "",
  });
  const [criteria, setCriteria] = useState(grant?.criteria.length ? grant.criteria : [""]);
  const [process, setProcess] = useState(grant?.process.length ? grant.process : [""]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const clean = (items: string[]) => items.map((item) => item.trim()).filter(Boolean);
      // An empty field is sent as empty text, because the API keeps the old value of a field it doesn't receive.
      const fields = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
      const data = {
        ...fields,
        // The API asks for this word so that a stray request can't change a public page.
        confirmation: "confirm",
        criteria: clean(criteria),
        // The API reads this as UTC.
        deadlineAt: values.deadlineAt ? new Date(values.deadlineAt).toISOString().slice(0, 16) : undefined,
        process: clean(process),
      };
      if (grant) await resources.updateGrant(grant.id, data);
      else await resources.createGrant(data);
      toast.success(grant ? "Grant saved." : "Grant published.");
      navigate({ to: "/manage/platform/resources" });
    } catch (error) {
      console.error("Failed to save the grant.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't save the grant.");
      setSaving(false);
    }
  };

  const getField = (name: keyof typeof values) => ({
    disabled: saving,
    id: name,
    value: values[name],
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  return (
    <PageShell>
      <form onSubmit={handleSubmit}>
        <PageHeader>
          <PageHeading>
            <PageTitle>{grant ? "Edit Grant" : "Add Grant"}</PageTitle>
            <PageDescription>Everyone can read this under Resources.</PageDescription>
          </PageHeading>
        </PageHeader>

        <FormSection title={"Grant"}>
          <Field id={"name"} label={"Name"}>
            <Input {...getField("name")} maxLength={300} required />
          </Field>
          <div className={"grid gap-5 sm:grid-cols-2"}>
            <Field id={"provider"} label={"Provider"}>
              <Input {...getField("provider")} maxLength={300} required />
            </Field>
            <Field id={"location"} label={"Location"}>
              <Input {...getField("location")} maxLength={300} />
            </Field>
            <Field id={"grant"} label={"Funding"}>
              <Input {...getField("grant")} maxLength={300} placeholder={"Up to 50% of costs"} />
            </Field>
            <Field id={"deadlineAt"} label={"Deadline"}>
              <Input {...getField("deadlineAt")} type={"datetime-local"} />
            </Field>
          </div>
          <Field id={"description"} label={"Description"}>
            <Textarea {...getField("description")} className={"min-h-28"} maxLength={20_000} />
          </Field>
        </FormSection>

        <FormSection description={"Where people read more, apply, and ask questions."} title={"Links and Contact"}>
          <div className={"grid gap-5 sm:grid-cols-2"}>
            <Field id={"websiteUrl"} label={"Website"}>
              <Input {...getField("websiteUrl")} placeholder={"https://"} type={"url"} />
            </Field>
            <Field id={"applyUrl"} label={"Application Form"}>
              <Input {...getField("applyUrl")} placeholder={"https://"} type={"url"} />
            </Field>
            <Field id={"providerEmail"} label={"Email"}>
              <Input {...getField("providerEmail")} type={"email"} />
            </Field>
            <Field id={"providerPhone"} label={"Phone"}>
              <Input {...getField("providerPhone")} maxLength={100} type={"tel"} />
            </Field>
          </div>
        </FormSection>

        <FormSection description={"Who can apply."} title={"Eligibility"}>
          <TextList
            addLabel={"Add Requirement"}
            disabled={saving}
            items={criteria}
            noun={"Requirement"}
            onChange={setCriteria}
          />
        </FormSection>

        <FormSection description={"What an applicant does, in order."} title={"How to Apply"}>
          <TextList
            addLabel={"Add Step"}
            disabled={saving}
            items={process}
            noun={"Step"}
            numbered
            onChange={setProcess}
          />
        </FormSection>

        <FormActions>
          <Button disabled={saving || !values.name.trim() || !values.provider.trim()} type={"submit"}>
            {grant ? "Save Grant" : "Publish Grant"}
          </Button>
          <Button asChild variant={"ghost"}>
            <Link to="/manage/platform/resources">Cancel</Link>
          </Button>
        </FormActions>
      </form>
    </PageShell>
  );
}

function Field({ children, id, label }: { children: ReactNode; id: string; label: string }) {
  return (
    <div className={"grid content-start gap-2"}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function TextList({
  addLabel,
  disabled,
  items,
  noun,
  numbered,
  onChange,
}: {
  addLabel: string;
  disabled: boolean;
  items: string[];
  noun: string;
  numbered?: boolean;
  onChange: (items: string[]) => void;
}) {
  return (
    <div className={"flex flex-col items-start gap-3"}>
      {items.map((item, index) => (
        <div key={index} className={"flex w-full items-center gap-2"}>
          {numbered && (
            <span className={"w-5 shrink-0 text-sm text-muted-foreground tabular-nums"} aria-hidden={"true"}>
              {index + 1}.
            </span>
          )}
          <Input
            aria-label={`${noun} ${index + 1}`}
            disabled={disabled}
            maxLength={2000}
            value={item}
            onChange={(event) => onChange(items.map((text, place) => (place === index ? event.target.value : text)))}
          />
          {items.length > 1 && (
            <Button
              aria-label={`Remove ${noun} ${index + 1}`}
              disabled={disabled}
              size={"icon"}
              type={"button"}
              variant={"ghost"}
              onClick={() => onChange(items.filter((_, place) => place !== index))}
            >
              <XIcon />
            </Button>
          )}
        </div>
      ))}
      <Button
        disabled={disabled}
        size={"sm"}
        type={"button"}
        variant={"outline"}
        onClick={() => onChange([...items, ""])}
      >
        <PlusIcon />
        {addLabel}
      </Button>
    </div>
  );
}
