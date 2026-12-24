import type { UseFormReturn } from "react-hook-form";

import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { Input } from "#/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import currencies from "#/lib/options/currencies";
import type { PlanValues } from "#/routes/(platform)/manage/organization/services/$id/-components/plan-dialog";

export default function PlanPricing({
  disabled,
  form,
  locked,
}: {
  disabled: boolean;
  form: UseFormReturn<PlanValues>;
  locked: boolean;
}) {
  return (
    <>
      <FormField
        control={form.control}
        name={"type"}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Payment</FormLabel>
            <Select disabled={disabled || locked} value={field.value} onValueChange={field.onChange}>
              <FormControl>
                <SelectTrigger className={"w-full"}>
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value={"one_time"}>One-Time</SelectItem>
                {/* TODO: Implement recurring plans */}
                <SelectItem disabled value={"recurring"}>
                  Recurring (Coming Soon)
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <div className={"grid grid-cols-[auto_1fr] items-start gap-3"}>
        <FormField
          control={form.control}
          name={"currency"}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Currency</FormLabel>
              <Select disabled={disabled || locked} value={field.value} onValueChange={field.onChange}>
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
              <FormLabel>Price</FormLabel>
              <FormControl>
                <Input
                  name={field.name}
                  ref={field.ref}
                  disabled={disabled || locked}
                  inputMode={"decimal"}
                  min={0}
                  placeholder={"0.00"}
                  step={0.01}
                  type={"number"}
                  value={Number.isFinite(field.value) ? field.value : ""}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(event.target.value ? event.target.valueAsNumber : undefined)}
                />
              </FormControl>
              {!locked && <FormDescription>You can't change the price after you create the plan.</FormDescription>}
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </>
  );
}
