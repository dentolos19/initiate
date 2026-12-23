import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeftIcon, ShoppingCartIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import LoadingSpinner from "#/components/loading-spinner";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "#/components/ui/card";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { Textarea } from "#/components/ui/textarea";
import Form from "#/components/ui/wrappers/form";
import Image from "#/components/ui/wrappers/image";
import useBackend from "#/lib/backend/client";
import { Service, ServicePlan } from "#/lib/backend/schema";
import Link, { useParams, useRouter, useSearchParams } from "#/lib/navigation";
import domains from "#/lib/store/domains";
import { formatPrice, getLabel } from "#/lib/utils";

const schema = z.object({
  instructions: z.string().optional(),
});

export const Route = createFileRoute("/_platform/services/$id/order/")({ component: Page });

function Page() {
  const backend = useBackend();
  const router = useRouter();
  const params = useParams();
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

  const form = useForm({ resolver: zodResolver(schema) });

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
          router.push(`/manage/invoices/${result.invoice.id}`);
        })
        .catch((error: Error) => {
          console.error(error);
          toast.error(error.message);
        });
    });
  }

  function handleCancel() {
    router.push(`/services/${id}?planId=${planId}`);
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
      <div className="my-20 px-4 text-center">
        <h1 className="text-lg font-medium">No Plan Selected</h1>
        <p className="mt-2 text-sm text-muted-foreground">Choose a plan on the service page to order it.</p>
        <Button asChild className="mt-6">
          <Link href={`/services/${id}`}>Back to Service</Link>
        </Button>
      </div>
    );
  }

  if (
    loading ||
    loadedSelection?.id !== id ||
    loadedSelection.planId !== planId ||
    loadedSelection.backend !== backend.service
  ) {
    return (
      <div className={"my-20"}>
        <LoadingSpinner />
      </div>
    );
  }

  if (!service || !plan) {
    return <div className={"my-20 text-center"}>Service or plan not found.</div>;
  }

  return (
    <Form className={"flex w-full gap-4 p-4 max-lg:flex-col sm:p-6"} form={form} onSubmit={createSubmitHandler()}>
      {/* Left */}
      <div className={"flex-1 space-y-4"}>
        {/* Service Information */}
        <Card>
          <CardHeader>
            <CardTitle>
              <h1>Order Service</h1>
            </CardTitle>
            <CardDescription>Check the details before you pay.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={"flex border bg-card"}>
              <Image className={"aspect-square size-30"} src={service.imageUrl} alt={service.name} />
              <div className={"flex flex-1 flex-col justify-between p-4"}>
                <div>
                  <h2 className={"text-lg font-bold"}>{service.name}</h2>
                  <p className={"text-sm text-muted-foreground"}>{service.tagline || "No tagline available."}</p>
                </div>
                <div className={"flex gap-1"}>
                  {service.tags.map((tag) => (
                    <Badge key={tag} variant={"outline"}>
                      {getLabel(domains, tag, tag)}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Service Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Service Configuration</CardTitle>
            <CardDescription>Configure your service options and review the pricing details.</CardDescription>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name={"instructions"}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instructions</FormLabel>
                  <FormControl>
                    <Textarea
                      value={field.value}
                      placeholder={"I want this service to have…"}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>
      </div>

      {/* Right */}
      <div className={"lg:min-w-80"}>
        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={"flex justify-between"}>
              <span className={"text-sm text-muted-foreground"}>{plan.name}</span>
              <span className={"text-sm font-bold"}>{plan.priceData ? formatPrice(plan.priceData) : "Unknown"}</span>
            </div>
          </CardContent>
          <CardFooter className={"flex-col gap-2"}>
            <Button className={"w-full"} type={"submit"} variant={"default"} disabled={form.formState.isSubmitting}>
              <ShoppingCartIcon />
              <span>Continue to Payment</span>
            </Button>
            <Button
              className={"w-full"}
              type={"button"}
              variant={"outline"}
              disabled={form.formState.isSubmitting}
              onClick={handleCancel}
            >
              <ArrowLeftIcon />
              <span>Back to Service</span>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </Form>
  );
}
