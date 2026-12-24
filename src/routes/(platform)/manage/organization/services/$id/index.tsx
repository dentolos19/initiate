import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { EyeIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Form } from "#/components/ui/form";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/hooks/use-backend";
import type { Service } from "#/lib/client/schema";
import { pageHead } from "#/lib/seo";
import OverviewTab from "#/routes/(platform)/manage/organization/services/$id/-components/overview-tab";
import PlansTab from "#/routes/(platform)/manage/organization/services/$id/-components/plans-tab";
import { formSchema, type FormValues } from "#/routes/(platform)/manage/organization/services/$id/-form";

export const Route = createFileRoute("/(platform)/manage/organization/services/$id/")({
  component: Page,
  head: () => pageHead("Edit Service"),
});

function Page() {
  const backend = useBackend();
  const navigate = useNavigate();
  const params = Route.useParams();

  const id = params.id;
  const mode = id === "create" ? "create" : "edit";

  const { organization } = useSession();
  const form = useForm<FormValues>({ resolver: zodResolver(formSchema) });
  const { reset } = form;

  const [loading, setLoading] = useState<boolean>(true);
  const [service, setService] = useState<Service>();

  const save = form.handleSubmit(async (values) => {
    if (!organization) return;
    try {
      if (mode === "create") {
        const created = await backend.service.createService(organization.id, values);
        toast.success("Service created. Add a plan so people can order it.");
        navigate({ to: "/manage/organization/services/$id", params: { id: created.id }, replace: true });
        return;
      }
      await backend.service.updateService(id, values);
      reset(values);
      toast.success("Service saved.");
    } catch (error) {
      console.error("Failed to save the service.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't save the service.");
    }
  });

  useEffect(() => {
    if (mode === "create") {
      reset({
        type: "other",
        status: "draft",
      });
      setLoading(false);
      return;
    }

    backend.service
      .getService(id)
      .then((data) => {
        setService(data);
        reset({
          id: data.id,
          imageUrl: data.imageUrl ?? undefined,
          bannerUrl: data.bannerUrl ?? undefined,
          name: data.name,
          type: data.type,
          status: data.status,
          tagline: data.tagline ?? undefined,
          description: data.description ?? undefined,
          tags: data.tags ?? [],
        });
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, mode, backend.service, reset]);

  if (loading) {
    return <Loading />;
  }

  if (mode === "edit" && !service) {
    return (
      <Empty description={"It may have been removed, or the link may be wrong."} page title={"Service not found"}>
        <Button asChild>
          <Link to="/manage/organization/services">All Services</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <PageShell>
      <Form {...form}>
        <form onSubmit={save}>
          <PageHeader>
            <PageHeading>
              <PageTitle>{service?.name ?? "New Service"}</PageTitle>
              <PageDescription>
                {service ? "Edit how this service appears on the market, and its plans." : "Describe what you offer."}
              </PageDescription>
            </PageHeading>
            {service && (
              <Button asChild type={"button"} variant={"outline"}>
                <Link to="/services/$id" params={{ id: service.id }}>
                  <EyeIcon />
                  View Service
                </Link>
              </Button>
            )}
          </PageHeader>
          {service ? (
            <Tabs className={"gap-0"} defaultValue={"overview"}>
              <TabsList variant={"line"}>
                <TabsTrigger value={"overview"}>Overview</TabsTrigger>
                <TabsTrigger value={"plans"}>Plans</TabsTrigger>
              </TabsList>
              <TabsContent value={"overview"}>
                <OverviewTab form={form} isNew={false} />
              </TabsContent>
              <TabsContent value={"plans"}>
                <PlansTab data={service} />
              </TabsContent>
            </Tabs>
          ) : (
            <OverviewTab form={form} isNew />
          )}
        </form>
      </Form>
    </PageShell>
  );
}
