import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "#/components/ui/button";
import { Calendar } from "#/components/ui/calendar";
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
import { Textarea } from "#/components/ui/textarea";
import useBackend from "#/lib/backend/client";
import { OrderMilestone } from "#/lib/backend/connectors/orders";
import { cn, formatDate } from "#/lib/utils";

const schema = z.object({
  content: z.string().optional(),
  dueAt: z.date().optional(),
  name: z.string().trim().min(1, "Enter a name."),
});

export default function MilestoneDialog({
  milestone,
  open,
  orderId,
  onOpenChange,
  onSave,
}: {
  milestone?: OrderMilestone;
  open: boolean;
  orderId: string;
  onOpenChange: (open: boolean) => void;
  onSave: (milestone: OrderMilestone) => void;
}) {
  const backend = useBackend();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const form = useForm({ defaultValues: { content: "", name: "" }, resolver: zodResolver(schema) });
  const { reset } = form;
  const busy = form.formState.isSubmitting;

  useEffect(() => {
    if (!open) return;
    reset({
      content: milestone?.content ?? "",
      dueAt: milestone?.dueAt ? new Date(milestone.dueAt) : undefined,
      name: milestone?.name ?? "",
    });
  }, [milestone, open, reset]);

  const save = form.handleSubmit(async (values) => {
    const data = {
      content: values.content ?? "",
      dueAt: values.dueAt?.toISOString(),
      name: values.name,
      status: milestone?.status ?? "draft",
    };
    try {
      onSave(
        milestone
          ? await backend.orders.updateOrderMilestone(orderId, milestone.id, data)
          : await backend.orders.createOrderMilestone(orderId, data),
      );
      toast.success(milestone ? "Milestone saved." : "Milestone added.");
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save the milestone.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't save the milestone.");
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form {...form}>
          <form className={"contents"} noValidate onSubmit={save}>
            <DialogHeader>
              <DialogTitle>{milestone ? "Edit Milestone" : "Add Milestone"}</DialogTitle>
              <DialogDescription>
                The buyer sees this on the order. You can change its status once the order is confirmed.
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
                      <Input {...field} disabled={busy} placeholder={"First draft"} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={"content"}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} disabled={busy} placeholder={"What is done when you reach it."} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={"dueAt"}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date (Optional)</FormLabel>
                    <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            className={cn(
                              "w-full justify-between font-normal",
                              !field.value && "text-muted-foreground",
                            )}
                            disabled={busy}
                            type={"button"}
                            variant={"outline"}
                          >
                            {field.value ? formatDate(field.value) : "Choose a date"}
                            <CalendarIcon />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className={"w-auto p-0"} align={"start"}>
                        <Calendar
                          autoFocus
                          defaultMonth={field.value}
                          disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                          mode={"single"}
                          selected={field.value}
                          onSelect={(date) => {
                            field.onChange(date);
                            setCalendarOpen(false);
                          }}
                        />
                      </PopoverContent>
                    </Popover>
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
                {milestone ? "Save Milestone" : "Add Milestone"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
