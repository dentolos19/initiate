import { zodResolver } from "@hookform/resolvers/zod";
import { SelectValue } from "@radix-ui/react-select";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { Input } from "#/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger } from "#/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { Textarea } from "#/components/ui/textarea";
import useBackend from "#/lib/backend/client";
import { Service, ServicePlan } from "#/lib/backend/schema";
import PlanDeploymentTab from "#/routes/_platform/manage/organization/services/$id/-components/plan-deployment-tab";
import PlanFeaturesTab from "#/routes/_platform/manage/organization/services/$id/-components/plan-features-tab";
import PlanPricingTab from "#/routes/_platform/manage/organization/services/$id/-components/plan-pricing-tab";

export const schema = z.object({
  id: z.string().optional(),
  name: z.string(),
  description: z.string().optional(),
  status: z.string(),
  default: z.boolean(),
  type: z.string(),
  currency: z.string(),
  amount: z.number(),
});

export default function PlanDialog(props: {
  service: Service;
  plan?: ServicePlan;
  open?: boolean;
  setOpen?: (open: boolean) => void;
  reloadCallback?: () => void;
}) {
  const backend = useBackend();
  const form = useForm({ resolver: zodResolver(schema) });
  const { reset } = form;

  function createSubmitHandler() {
    return form.handleSubmit(async (data) => {
      try {
        if (props.plan) {
          await backend.service.updateServicePlan(props.service.id, props.plan.id, data);
          toast.success("Plan saved.");
        } else {
          await backend.service.createServicePlan(props.service.id, {
            ...data,
            data: {
              type: data.type,
              currency: data.currency,
              unit_amount: Math.round(data.amount * 100),
            },
          });
          toast.success("Plan created.");
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save the plan.");
        return;
      }

      props.reloadCallback?.();
      props.setOpen?.(false);
    });
  }

  function createDeleteHandler() {
    return async () => {
      if (!props.plan) return;

      try {
        await backend.service.deleteServicePlan(props.service.id, props.plan.id);
        toast.success("Plan deleted.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not delete the plan.");
        return;
      }

      props.reloadCallback?.();
      props.setOpen?.(false);
    };
  }

  function handleClose() {
    props.setOpen?.(false);
  }

  useEffect(() => {
    if (!props.open) return;
    const price = props.plan?.priceData;
    reset({
      id: props.plan?.id,
      name: props.plan?.name,
      description: props.plan?.description ?? undefined,
      status: props.plan?.status ?? "active",
      default: props.plan?.default ?? false,
      type: props.plan?.priceData?.type ?? "one_time",
      currency: props.plan?.priceData?.currency ?? "sgd",
      amount: price && "unit_amount" in price ? price.unit_amount / 100 : 5,
    });
  }, [props.open, props.plan, reset]);

  return (
    <Dialog open={props.open} onOpenChange={props.setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{props.plan ? "Edit Plan" : "New Plan"}</DialogTitle>
          <DialogDescription>
            {props.plan ? "Edit the plan details." : "Create a new plan for your service."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <div className={"space-y-4"}>
            {/* Name */}
            <FormField
              control={form.control}
              name={"name"}
              render={({ field, formState }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      value={field.value}
                      placeholder={"My Plan"}
                      onChange={field.onChange}
                      disabled={formState.isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name={"description"}
              render={({ field, formState }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      value={field.value}
                      placeholder={"Expect something amazing!"}
                      onChange={field.onChange}
                      disabled={formState.isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Status */}
            <FormField
              control={form.control}
              name={"status"}
              render={({ field, formState }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>

                  <Select value={field.value} disabled={formState.isSubmitting} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className={"w-full"}>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={"active"}>Active</SelectItem>
                    </SelectContent>
                  </Select>

                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Status */}
            <FormField
              control={form.control}
              name={"default"}
              render={({ field, formState }) => (
                <FormItem className={"flex items-center"}>
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      disabled={formState.isSubmitting}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel>Default</FormLabel>
                </FormItem>
              )}
            />

            <Tabs defaultValue={"pricing"}>
              <TabsList className={"w-full"}>
                <TabsTrigger value={"pricing"}>Pricing</TabsTrigger>
                <TabsTrigger value={"features"}>Features</TabsTrigger>
                <TabsTrigger value={"deployment"}>Deployment</TabsTrigger>
              </TabsList>

              <TabsContent value={"pricing"}>
                <PlanPricingTab form={form} />
              </TabsContent>

              <TabsContent value={"features"}>
                <PlanFeaturesTab form={form} />
              </TabsContent>

              <TabsContent value={"deployment"}>
                <PlanDeploymentTab form={form} />
              </TabsContent>
            </Tabs>
          </div>
        </Form>
        <DialogFooter>
          <Button variant={"outline"} onClick={handleClose}>
            Cancel
          </Button>
          {props.plan && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant={"destructive"}>Delete</Button>
              </PopoverTrigger>
              <PopoverContent className={"w-60"}>
                <h3 className={"mb-1 font-bold"}>Are you sure?</h3>
                <p className={"mb-2 text-sm text-muted-foreground"}>This action is permanent!</p>
                <Button variant={"destructive"} onClick={createDeleteHandler()}>
                  Delete
                </Button>
              </PopoverContent>
            </Popover>
          )}
          <Button variant={"default"} onClick={createSubmitHandler()}>
            {props.plan ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
