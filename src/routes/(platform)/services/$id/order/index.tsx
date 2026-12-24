import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import Loading from "#/components/loading";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Textarea } from "#/components/ui/textarea";
import Form from "#/components/ui/wrappers/form";
import Image from "#/components/ui/wrappers/image";
import useBackend from "#/hooks/use-backend";
import useSearchParams from "#/hooks/use-search-params";
import { getSession } from "#/lib/auth/auth.functions";
import { Service, ServicePlan } from "#/lib/client/schema";
import { formatPrice, formatPriceModel } from "#/lib/utils";

const schema = z.object({
  instructions: z.string().optional(),
});

export const Route = createFileRoute("/(platform)/services/$id/order/")({
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    if (!session) throw redirect({ href: `/auth?redirect=${encodeURIComponent(location.href)}` });
  },
  component: Page,
});

function Page() {
  const backend = useBackend();
  const navigate = useNavigate();
  const params = Route.useParams();
  const searchParams = useSearchParams();

  const id = params.id as string;
  const planId = searchParams.get("planId") || undefined;

  const [loading, setLoading] = useState<boolean>(true);
  const [service, setService] = useState<Service>();
  const [plan, setPlan] = useState<ServicePlan>();
  const [loadedSelection, setLoadedSelection] = useState<{
    id: string;
    planId: string;
    backend: typeof backend.service;
  }>();

  const form = useForm({ defaultValues: { instructions: "" }, resolver: zodResolver(schema) });

  function createSubmitHandler() {
    return form.handleSubmit(async (values) => {
      if (
        !planId ||
        loadedSelection?.id !== id ||
        loadedSelection.planId !== planId ||
        loadedSelection.backend !== backend.service
      )
        return;
      await backend.service
        .orderServicePlan(id, planId, values)
        .then((result) => {
          toast.success("Order created. Continue with payment.");
          navigate({ to: "/manage/invoices/$id", params: { id: result.invoice.id } });
        })
        .catch((error: Error) => {
          console.error(error);
          toast.error(error.message);
        });
    });
  }

  useEffect(() => {
    if (!planId) {
      setLoading(false);
      setService(undefined);
      setPlan(undefined);
      setLoadedSelection(undefined);
      return;
    }
    let active = true;
    setLoading(true);
    setService(undefined);
    setPlan(undefined);
    Promise.all([backend.service.getService(id), backend.service.getServicePlan(id, planId)])
      .then(([service, plan]) => {
        if (!active) return;
        setService(service);
        setPlan(plan);
      })
      .catch((error: Error) => {
        if (!active) return;
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        if (!active) return;
        setLoadedSelection({ id, planId, backend: backend.service });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [backend.service, id, planId]);

  if (!planId) {
    return (
      <Empty page title={"No plan selected"} description={"Choose a plan on the service page to order it."}>
        <Button asChild>
          <Link to="/services/$id" params={{ id }}>
            Back to Service
          </Link>
        </Button>
      </Empty>
    );
  }

  if (
    loading ||
    loadedSelection?.id !== id ||
    loadedSelection.planId !== planId ||
    loadedSelection.backend !== backend.service
  ) {
    return <Loading />;
  }

  if (!service || !plan) {
    return (
      <Empty page title={"This plan is not available"} description={"It may have changed since you opened the page."}>
        <Button asChild>
          <Link to="/services/$id" params={{ id }}>
            Back to Service
          </Link>
        </Button>
      </Empty>
    );
  }

  const submitting = form.formState.isSubmitting;

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Order Service</PageTitle>
          <PageDescription>Tell the provider what you need, then continue to payment.</PageDescription>
        </PageHeading>
      </PageHeader>
      <Form className={"grid lg:grid-cols-[minmax(0,1fr)_22rem]"} form={form} onSubmit={createSubmitHandler()}>
        <div className={"space-y-6 p-4 sm:p-6"}>
          <div className={"flex items-center gap-4"}>
            <Image className={"size-16 shrink-0 rounded-lg border"} src={service.imageUrl} alt={service.name} />
            <div className={"min-w-0"}>
              <h2 className={"font-semibold"}>{service.name}</h2>
              {service.tagline && <p className={"text-sm text-muted-foreground"}>{service.tagline}</p>}
            </div>
          </div>

          <FormField
            control={form.control}
            name={"instructions"}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Instructions for the Provider (Optional)</FormLabel>
                <FormControl>
                  <Textarea {...field} className={"min-h-40"} disabled={submitting} />
                </FormControl>
                <FormDescription>
                  Include dates, links, and anything the provider should know before starting.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <aside className={"border-t bg-muted/50 p-4 sm:p-6 lg:border-t-0 lg:border-l"}>
          <h2 className={"text-lg font-semibold tracking-tight"}>Order Summary</h2>
          <dl className={"mt-3 text-sm"}>
            <div className={"flex justify-between gap-4 border-b py-3"}>
              <dt className={"text-muted-foreground"}>Plan</dt>
              <dd className={"text-right font-medium"}>{plan.name}</dd>
            </div>
            {plan.priceData && (
              <div className={"flex justify-between gap-4 border-b py-3"}>
                <dt className={"text-muted-foreground"}>Billing</dt>
                <dd className={"text-right font-medium"}>{formatPriceModel(plan.priceData)}</dd>
              </div>
            )}
            <div className={"flex items-baseline justify-between gap-4 py-3"}>
              <dt className={"font-medium"}>Price</dt>
              <dd className={"text-right text-xl font-semibold tabular-nums"}>
                {plan.priceData ? formatPrice(plan.priceData) : "Price on request"}
              </dd>
            </div>
          </dl>
          <div className={"mt-3 grid gap-2"}>
            <Button size={"lg"} type={"submit"} disabled={submitting}>
              {submitting ? "Creating Order…" : "Continue to Payment"}
            </Button>
            <Button size={"lg"} variant={"ghost"} asChild>
              <Link to="/services/$id" params={{ id }}>
                Back to Service
              </Link>
            </Button>
          </div>
        </aside>
      </Form>
    </PageShell>
  );
}
