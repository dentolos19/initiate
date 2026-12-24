import { zodResolver } from "@hookform/resolvers/zod";
import { type FormEvent, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { usePrompt } from "#/components/providers/prompt";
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
import { Textarea } from "#/components/ui/textarea";
import useBackend from "#/hooks/use-backend";
import type { Service, ServicePlan } from "#/lib/client/schema";
import { toMinorUnits } from "#/lib/utils";
import PlanPricing from "#/routes/(platform)/manage/organization/services/$id/-components/plan-pricing";

const schema = z.object({
  amount: z.number({ error: "Enter a price." }).positive("Enter a price above 0."),
  currency: z.string(),
  default: z.boolean(),
  description: z.string().optional(),
  id: z.string().optional(),
  name: z.string().trim().min(1, "Enter a name."),
  status: z.string(),
  type: z.string(),
});

export type PlanValues = z.infer<typeof schema>;

export default function PlanDialog({
  open,
  plan,
  service,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  plan?: ServicePlan;
  service: Service;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
}) {
  const backend = useBackend();
  const { confirm } = usePrompt();
  const [deleting, setDeleting] = useState(false);
  const form = useForm<PlanValues>({ resolver: zodResolver(schema) });
  const { reset } = form;
  const busy = deleting || form.formState.isSubmitting;

  useEffect(() => {
    if (!open) return;
    const price = plan?.priceData;
    reset({
      amount: price && "unit_amount" in price ? price.unit_amount / 100 : undefined,
      currency: price?.currency ?? "sgd",
      default: plan?.default ?? false,
      description: plan?.description ?? "",
      id: plan?.id,
      name: plan?.name ?? "",
      status: plan?.status ?? "active",
      type: price?.type ?? "one_time",
    });
  }, [open, plan, reset]);

  const save = form.handleSubmit(async (values) => {
    try {
      if (plan) {
        await backend.service.updateServicePlan(service.id, plan.id, values);
      } else {
        await backend.service.createServicePlan(service.id, {
          ...values,
          data: { currency: values.currency, type: values.type, unit_amount: toMinorUnits(values.amount) },
        });
      }
      toast.success(plan ? "Plan saved." : "Plan created.");
      onSave();
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save the plan.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't save the plan.");
    }
  });

  const handleSubmit = (event: FormEvent) => {
    // The service form contains this dialog in React, so its submit would run too.
    event.stopPropagation();
    void save(event);
  };

  const handleDelete = async () => {
    if (!plan) return;
    if (!(await confirm(`People can no longer order “${plan.name}”. This cannot be undone.`, "Delete Plan?", "Delete")))
      return;
    setDeleting(true);
    try {
      await backend.service.deleteServicePlan(service.id, plan.id);
      toast.success("Plan deleted.");
      onSave();
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to delete the plan.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't delete the plan.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form {...form}>
          <form className={"contents"} noValidate onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{plan ? "Edit Plan" : "New Plan"}</DialogTitle>
              <DialogDescription>
                {plan
                  ? "The price stays as it was when you created the plan."
                  : "What people can order, and its price."}
              </DialogDescription>
            </DialogHeader>
            <div className={"flex flex-col gap-4"}>
              <FormField
                control={form.control}
                name={"name"}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={busy} placeholder={"Starter"} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={"description"}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} disabled={busy} placeholder={"What the buyer gets."} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <PlanPricing disabled={busy} form={form} locked={!!plan} />
              <FormField
                control={form.control}
                name={"default"}
                render={({ field }) => (
                  <FormItem className={"flex items-center gap-2"}>
                    <FormControl>
                      <Checkbox checked={field.value} disabled={busy} onCheckedChange={field.onChange} />
                    </FormControl>
                    <FormLabel>Show this plan's price on the market</FormLabel>
                  </FormItem>
                )}
              />
              <p className={"text-sm text-muted-foreground"}>Plan features and deployment options are coming soon.</p>
            </div>
            <DialogFooter>
              {plan && (
                <Button
                  className={"text-destructive sm:mr-auto"}
                  disabled={busy}
                  type={"button"}
                  variant={"ghost"}
                  onClick={handleDelete}
                >
                  Delete Plan
                </Button>
              )}
              <Button disabled={busy} type={"button"} variant={"outline"} onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button disabled={busy} type={"submit"}>
                {plan ? "Save Plan" : "Create Plan"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
