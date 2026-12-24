import { Loader2Icon } from "lucide-react";
import type { ChangeEvent } from "react";

import { Button } from "#/components/ui/button";
import ImageField from "#/components/ui/custom/image-field";
import { MultiSelect } from "#/components/ui/custom/multi-select";
import { RichEditor } from "#/components/ui/custom/rich";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { FormActions, FormSection } from "#/components/ui/form-section";
import { Input } from "#/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import { useImageUpload } from "#/hooks/use-image-upload";
import domains from "#/lib/options/domains";
import serviceStatus from "#/lib/options/service-status";
import { FormController } from "#/routes/(platform)/manage/organization/services/$id/-form";

export default function OverviewTab({ form, isNew }: { form: FormController; isNew: boolean }) {
  const { upload, uploading } = useImageUpload<"banner" | "image">();
  const { isDirty, isSubmitting } = form.formState;
  const busy = isSubmitting || uploading !== undefined;

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>, target: "banner" | "image") => {
    const url = await upload(event, target);
    if (url) form.setValue(target === "image" ? "imageUrl" : "bannerUrl", url, { shouldDirty: true });
  };

  return (
    <>
      <FormSection
        description={"The image shows in lists, and the banner on the service page. Up to 5 MB each."}
        title={"Pictures"}
      >
        <div className={"flex gap-4 max-sm:flex-col"}>
          <FormField
            control={form.control}
            name={"imageUrl"}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Image</FormLabel>
                <ImageField
                  className={"size-32"}
                  disabled={busy}
                  id={"service-image"}
                  name={"Image"}
                  uploading={uploading === "image"}
                  value={field.value}
                  onChange={(event) => void uploadImage(event, "image")}
                />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={"bannerUrl"}
            render={({ field }) => (
              <FormItem className={"min-w-0 flex-1"}>
                <FormLabel>Banner</FormLabel>
                <ImageField
                  className={"h-32 w-full"}
                  disabled={busy}
                  id={"service-banner"}
                  name={"Banner"}
                  uploading={uploading === "banner"}
                  value={field.value}
                  onChange={(event) => void uploadImage(event, "banner")}
                />
              </FormItem>
            )}
          />
        </div>
      </FormSection>

      <FormSection title={"Listing"}>
        <FormField
          control={form.control}
          name={"name"}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} value={field.value ?? ""} placeholder={"Invoice Reader"} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={"tagline"}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tagline</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  placeholder={"Reads supplier invoices and fills in your accounts."}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormDescription>Say what it does in one sentence. Buyers see this in search.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={"tags"}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Categories</FormLabel>
              <FormControl>
                <MultiSelect
                  disabled={isSubmitting}
                  options={domains}
                  placeholder={"Add Category"}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                />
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
              <span className={"text-sm font-medium"}>Description</span>
              <RichEditor value={field.value} disabled={isSubmitting} onValueChange={field.onChange} />
              <FormMessage />
            </FormItem>
          )}
        />
      </FormSection>

      <FormSection description={"Only published services appear on the market."} title={"Visibility"}>
        <FormField
          control={form.control}
          name={"status"}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select value={field.value} disabled={isSubmitting} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className={"w-full sm:w-60"}>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {serviceStatus.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </FormSection>

      <FormActions>
        <Button type={"submit"} disabled={busy || !isDirty}>
          {isSubmitting && <Loader2Icon className={"animate-spin motion-reduce:animate-none"} />}
          {isSubmitting ? "Saving…" : isNew ? "Create Service" : "Save Service"}
        </Button>
        <span className={"text-sm text-muted-foreground"} role={"status"}>
          {isNew
            ? "You can add plans once the service is created."
            : isDirty && !isSubmitting
              ? "You have unsaved changes."
              : ""}
        </span>
      </FormActions>
    </>
  );
}
