import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { EyeIcon, Loader2Icon } from "lucide-react";
import { type ChangeEvent, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import Loading from "#/components/loading";
import { Button } from "#/components/ui/button";
import ImageField from "#/components/ui/custom/image-field";
import { RichEditor } from "#/components/ui/custom/rich";
import Empty from "#/components/ui/empty";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "#/components/ui/form";
import { FormActions, FormSection } from "#/components/ui/form-section";
import { Input } from "#/components/ui/input";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import { Textarea } from "#/components/ui/textarea";
import FormWrapper from "#/components/ui/wrappers/form";
import { authClient } from "#/lib/auth/auth";
import useBackend from "#/lib/backend/client";
import { User } from "#/lib/backend/schema";
import { useImageUpload } from "#/lib/hooks/use-image-upload";
import Link from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";
import countries from "#/lib/store/countries";
import PasswordForm from "#/routes/_platform/manage/(user)/-components/password-form";

const schema = z.object({
  bannerUrl: z.string().optional(),
  description: z.string().max(20_000, "Your description is too long.").optional(),
  firstName: z.string().trim().min(1, "Enter your first name.").max(80, "Keep your first name under 80 characters."),
  imageUrl: z.string().optional(),
  lastName: z.string().trim().max(80, "Keep your last name under 80 characters."),
  location: z.string().min(1, "Select your location."),
  prompt: z.string().max(1_000, "Keep your goals under 1,000 characters.").optional(),
  tagline: z.string().max(160, "Keep your tagline under 160 characters.").optional(),
});

/** Older profiles hold a country code, and the list works with names. */
function getCountryName(location: string | null | undefined) {
  return countries.find((country) => country.value === location)?.label ?? location ?? "";
}

type ProfileValues = z.infer<typeof schema>;

export const Route = createFileRoute("/_platform/manage/(user)/")({ component: Page });

function Page() {
  const backend = useBackend();
  const session = useSession();
  const form = useForm<ProfileValues>({
    defaultValues: {
      bannerUrl: "",
      description: "",
      firstName: "",
      imageUrl: "",
      lastName: "",
      location: "",
      prompt: "",
      tagline: "",
    },
    resolver: zodResolver(schema),
  });

  const [loading, setLoading] = useState(true);
  const { upload, uploading } = useImageUpload<"banner" | "photo">();
  const [user, setUser] = useState<User>();

  const save = form.handleSubmit(async (values) => {
    try {
      const authResult = await authClient.updateUser({
        image: values.imageUrl || null,
        lastName: values.lastName,
        name: values.firstName,
      });
      if (authResult.error) {
        throw new Error(authResult.error.message ?? "We couldn't save your profile.");
      }

      const updatedUser = await backend.user.updateUser("current", {
        bannerUrl: values.bannerUrl,
        description: values.description,
        location: values.location,
        prompt: values.prompt,
        tagline: values.tagline,
      });

      setUser(updatedUser);
      await session.refreshUser();
      form.reset(values);
      toast.success("Profile saved.");
    } catch (saveError) {
      console.error("Failed to update the user's profile.", saveError);
      toast.error(saveError instanceof Error ? saveError.message : "We couldn't save your profile.");
    }
  });

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>, target: "banner" | "photo") => {
    const url = await upload(event, target);
    if (url) form.setValue(target === "photo" ? "imageUrl" : "bannerUrl", url, { shouldDirty: true });
  };

  useEffect(() => {
    if (!session.user) return;

    backend.user
      .getUser("current")
      .then((currentUser) => {
        setUser(currentUser);
        form.reset({
          bannerUrl: currentUser.bannerUrl ?? "",
          description: currentUser.description ?? "",
          firstName: currentUser.firstName,
          imageUrl: currentUser.imageUrl ?? "",
          lastName: currentUser.lastName,
          location: getCountryName(currentUser.location),
          prompt: currentUser.prompt ?? "",
          tagline: currentUser.tagline ?? "",
        });
      })
      .catch((loadError: Error) => {
        console.error("Failed to load the user's profile.", loadError);
        toast.error(loadError.message);
      })
      .finally(() => setLoading(false));
  }, [backend.user, form, session.user]);

  if (loading) return <Loading />;

  if (!user) {
    return (
      <Empty description={"Check your connection and reload the page."} page title={"We couldn't load your profile."}>
        <Button onClick={() => window.location.reload()}>Reload Page</Button>
      </Empty>
    );
  }

  const submitting = form.formState.isSubmitting;
  const busy = submitting || uploading !== undefined;

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Profile</PageTitle>
          <PageDescription>This is how other people see you on Initiate.</PageDescription>
        </PageHeading>
        <Button type="button" variant="outline" asChild>
          <Link href={`/users/${user.id}`}>
            <EyeIcon />
            View Profile
          </Link>
        </Button>
      </PageHeader>
      <FormWrapper form={form} onSubmit={save}>
        <FormSection description={"Images up to 5 MB."} title={"Pictures"}>
          <div className={"flex gap-4 max-sm:flex-col"}>
            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Photo</FormLabel>
                  <ImageField
                    className={"size-32"}
                    disabled={busy}
                    id={"photo"}
                    name={"Photo"}
                    uploading={uploading === "photo"}
                    value={field.value}
                    onChange={(event) => void uploadImage(event, "photo")}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bannerUrl"
              render={({ field }) => (
                <FormItem className={"min-w-0 flex-1"}>
                  <FormLabel>Banner</FormLabel>
                  <ImageField
                    className={"h-32 w-full"}
                    disabled={busy}
                    id={"banner"}
                    name={"Banner"}
                    uploading={uploading === "banner"}
                    value={field.value}
                    onChange={(event) => void uploadImage(event, "banner")}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection title={"About You"}>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name</FormLabel>
                  <FormControl>
                    <Input autoComplete="given-name" disabled={submitting} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last Name</FormLabel>
                  <FormControl>
                    <Input autoComplete="family-name" disabled={submitting} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location</FormLabel>
                <Select value={field.value} disabled={submitting} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a location" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {countries.map((country) => (
                      <SelectItem key={country.value} value={country.label}>
                        {country.label}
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
            name="tagline"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tagline</FormLabel>
                <FormControl>
                  <Input placeholder="I run a bakery in Tampines." disabled={submitting} {...field} />
                </FormControl>
                <FormDescription>One sentence about what you do.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <span className={"text-sm font-medium"}>Description</span>
                <RichEditor disabled={submitting} value={field.value} onValueChange={field.onChange} />
                <FormMessage />
              </FormItem>
            )}
          />
        </FormSection>

        <FormSection description={"Helps Initiate suggest services that fit you."} title={"Your Goals"}>
          <FormField
            control={form.control}
            name="prompt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>What do you want to get done?</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="I want to answer customers faster without hiring."
                    disabled={submitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormSection>

        <FormActions>
          <Button type="submit" disabled={busy || !form.formState.isDirty}>
            {submitting && <Loader2Icon className="animate-spin motion-reduce:animate-none" />}
            {submitting ? "Saving…" : "Save Profile"}
          </Button>
          <span className={"text-sm text-muted-foreground"} role={"status"}>
            {form.formState.isDirty && !submitting ? "You have unsaved changes." : ""}
          </span>
        </FormActions>
      </FormWrapper>

      <PasswordForm />
    </PageShell>
  );
}
