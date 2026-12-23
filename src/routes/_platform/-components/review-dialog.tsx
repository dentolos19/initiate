import { zodResolver } from "@hookform/resolvers/zod";
import { StarIcon } from "lucide-react";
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
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import Form from "#/components/ui/wrappers/form";
import { cn } from "#/lib/utils";

const schema = z.object({
  message: z.string().trim().min(1, "Write a few words about your experience."),
  stars: z.number().min(1, "Choose a rating.").max(5),
  title: z.string().trim().min(1, "Add a title."),
});

export type ReviewValues = z.infer<typeof schema>;

export default function ReviewDialog(props: {
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ReviewValues) => Promise<void>;
  open: boolean;
  review?: ReviewValues;
  subject: "organization" | "service";
}) {
  const { open, review } = props;
  const form = useForm<ReviewValues>({
    defaultValues: { message: "", stars: 0, title: "" },
    resolver: zodResolver(schema),
  });
  const { reset } = form;
  const submitting = form.formState.isSubmitting;

  const submit = form.handleSubmit(async (values) => {
    try {
      await props.onSubmit(values);
      props.onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not save your review.");
    }
  });

  useEffect(() => {
    if (open) reset({ message: review?.message ?? "", stars: review?.stars ?? 0, title: review?.title ?? "" });
  }, [open, review, reset]);

  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent>
        <Form className={"grid gap-5"} form={form} onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{review ? "Edit Review" : "Write a Review"}</DialogTitle>
            <DialogDescription>Your name appears next to your review of this {props.subject}.</DialogDescription>
          </DialogHeader>

          <FormField
            control={form.control}
            name={"stars"}
            render={({ field }) => (
              <FormItem>
                <fieldset disabled={submitting}>
                  <legend className={"text-sm font-medium"}>Rating</legend>
                  <div className={"mt-1 -ml-2 flex"}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <label
                        key={star}
                        className={
                          "relative grid size-11 cursor-pointer place-items-center rounded-md has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                        }
                      >
                        <input
                          aria-label={star === 1 ? "1 star" : `${star} stars`}
                          checked={field.value === star}
                          className={"absolute inset-0 cursor-pointer opacity-0"}
                          name={field.name}
                          onChange={() => field.onChange(star)}
                          type={"radio"}
                          value={star}
                        />
                        <StarIcon
                          aria-hidden={"true"}
                          className={cn(
                            "size-6 transition-colors",
                            star <= field.value ? "fill-warning text-warning" : "text-muted-foreground",
                          )}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name={"title"}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input {...field} disabled={submitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name={"message"}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Review</FormLabel>
                <FormControl>
                  <Textarea {...field} className={"min-h-28"} disabled={submitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <DialogFooter>
            <Button type={"submit"} disabled={submitting}>
              {submitting ? "Saving…" : review ? "Save Changes" : "Post Review"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
