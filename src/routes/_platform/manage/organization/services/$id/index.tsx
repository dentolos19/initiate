import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { Form } from "#/components/ui/form";
import { PageDescription, PageHeader, PageHeading, PageTitle } from "#/components/ui/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/lib/backend/client";
import { Service } from "#/lib/backend/schema";
import { useParams, useRouter } from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";
import OverviewTab from "#/routes/_platform/manage/organization/services/$id/-components/overview-tab";
import PlansTab from "#/routes/_platform/manage/organization/services/$id/-components/plans-tab";
import { formSchema, FormValues } from "#/routes/_platform/manage/organization/services/$id/-form";

export const Route = createFileRoute("/_platform/manage/organization/services/$id/")({ component: Page });

function Page() {
  const backend = useBackend();
  const router = useRouter();
  const params = useParams();

  const id = params.id as string;
  const mode = id === "create" ? "create" : "edit";

  const { organization } = useSession();
  const form = useForm<FormValues>({ resolver: zodResolver(formSchema) });
  const { reset } = form;

  const [loading, setLoading] = useState<boolean>(true);
  const [service, setService] = useState<Service>();

  function createSaveHandler() {
    return form.handleSubmit(async (values: FormValues) => {
      if (mode === "create") {
        await backend.service
          .createService(organization!.id!, values)
          .then((service) => {
            toast.success("Service created.");
            router.replace(`/manage/organization/services/${service.id}`);
          })
          .catch((error: Error) => {
            console.error(error);
            toast.error(error.message);
          });
      } else {
        await backend.service
          .updateService(id, values)
          .then(() => {
            toast.success("Service saved.");
          })
          .catch((error: Error) => {
            console.error(error);
            toast.error(error.message);
          });
      }
    });
  }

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

  return (
    <Form {...form}>
      <form onSubmit={createSaveHandler()}>
        <PageHeader>
          <PageHeading>
            <PageTitle>{mode === "create" ? "New Service" : (service?.name ?? "Service")}</PageTitle>
            <PageDescription>Edit how this service appears on the market, and its plans.</PageDescription>
          </PageHeading>
        </PageHeader>
        <Tabs className={"gap-0"} defaultValue={"overview"}>
          <TabsList className={"w-full rounded-none border-b bg-sidebar"}>
            <TabsTrigger value={"overview"}>Overview</TabsTrigger>
            <TabsTrigger value={"plans"} disabled={mode === "create"}>
              Plans
            </TabsTrigger>
          </TabsList>
          <TabsContent value={"overview"}>
            <OverviewTab form={form} />
          </TabsContent>
          <TabsContent value={"plans"}>
            <PlansTab data={service!} />
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
}
