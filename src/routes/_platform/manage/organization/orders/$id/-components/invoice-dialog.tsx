import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "#/components/ui/button";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import { Textarea } from "#/components/ui/textarea";
import useBackend from "#/lib/backend/client";
import { OrderInvoice, OrderMilestone } from "#/lib/backend/connectors/orders";
import { currencySchema } from "#/lib/backend/schema";
import currencies from "#/lib/store/currencies";
import { toMinorUnits } from "#/lib/utils";

const schema = z.object({
  amount: z.number({ error: "Enter an amount." }).min(0.01, "Enter an amount above 0."),
  currency: currencySchema,
  description: z.string().optional(),
  milestoneId: z.string(),
});

export default function InvoiceDialog({
  invoice,
  milestones,
  open,
  orderId,
  onOpenChange,
  onSave,
}: {
  invoice?: OrderInvoice;
  milestones: OrderMilestone[];
  open: boolean;
  orderId: string;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
}) {
  const backend = useBackend();
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const { reset } = form;
  const busy = form.formState.isSubmitting;

  useEffect(() => {
    if (!open) return;
    reset({
      amount: invoice ? invoice.amount / 100 : undefined,
      currency: invoice?.currency ?? "sgd",
      description: invoice?.description ?? "",
      milestoneId: invoice?.milestoneId ?? "none",
    });
  }, [invoice, open, reset]);

  const save = form.handleSubmit(async (values) => {
    const data = {
      amount: toMinorUnits(values.amount),
      currency: values.currency,
      description: values.description?.trim(),
      milestoneId: values.milestoneId === "none" ? null : values.milestoneId,
    };
    try {
      if (invoice) await backend.orders.updateOrderInvoice(invoice.id, data);
      else await backend.orders.createOrderInvoice(orderId, data);
      toast.success(invoice ? "Invoice saved." : "Invoice created. Finalize it so the buyer can pay.");
      onSave();
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save the invoice.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't save the invoice.");
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form {...form}>
          <form className={"contents"} noValidate onSubmit={save}>
            <DialogHeader>
              <DialogTitle>{invoice ? "Edit Invoice" : "New Invoice"}</DialogTitle>
              <DialogDescription>It stays a draft until you finalize it.</DialogDescription>
            </DialogHeader>
            <div className={"flex flex-col gap-4"}>
              <div className={"grid grid-cols-[auto_1fr] items-start gap-3"}>
                <FormField
                  control={form.control}
                  name={"currency"}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select disabled={busy || !!invoice} value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {currencies.map((currency) => (
                            <SelectItem key={currency.value} value={currency.value}>
                              {currency.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={"amount"}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input
                          name={field.name}
                          ref={field.ref}
                          disabled={busy}
                          inputMode={"decimal"}
                          min={0.01}
                          placeholder={"0.00"}
                          step={0.01}
                          type={"number"}
                          value={Number.isFinite(field.value) ? field.value : ""}
                          onBlur={field.onBlur}
                          onChange={(event) =>
                            field.onChange(event.target.value ? event.target.valueAsNumber : undefined)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name={"milestoneId"}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Milestone</FormLabel>
                    <Select disabled={busy} value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className={"w-full"}>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={"none"}>None</SelectItem>
                        {milestones.map((milestone) => (
                          <SelectItem key={milestone.id} value={milestone.id}>
                            {milestone.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={"description"}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} disabled={busy} placeholder={"What this invoice is for."} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button disabled={busy} type={"button"} variant={"outline"} onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button disabled={busy} type={"submit"}>
                {invoice ? "Save Invoice" : "Create Invoice"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
