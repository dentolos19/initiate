import { getRouteApi } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { type FormEvent, useState } from "react";

import PathLink from "#/components/path-link";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import useSearchParams from "#/hooks/use-search-params";
import { authClient } from "#/lib/auth/auth";
import { getAuthDestination } from "#/lib/auth/redirect";
import { Turnstile } from "#/routes/(public)/auth/-components/turnstile";

const authRoute = getRouteApi("/(public)/auth");

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const { siteKey } = authRoute.useLoaderData();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [pending, setPending] = useState(false);

  const isSignUp = mode === "sign-up";
  const destination = getAuthDestination(searchParams.get("redirect"));
  const onboardingDestination = `/onboarding?redirect=${encodeURIComponent(destination)}`;
  const alternateDestination = `${isSignUp ? "/auth" : "/auth/new"}?redirect=${encodeURIComponent(destination)}`;

  const handleToken = (token?: string) => {
    if (token) setCaptchaFailed(false);
    setCaptchaToken(token);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);

    const cleanName = name.trim();
    if (isSignUp && !cleanName) {
      setError("Enter your name.");
      return;
    }

    if (!captchaToken) {
      setError("Complete the verification and try again.");
      return;
    }

    setPending(true);
    const fetchOptions = { headers: { "x-captcha-response": captchaToken } };
    try {
      const [firstName = "", ...lastNameParts] = cleanName.split(/\s+/);
      const result = isSignUp
        ? await authClient.signUp.email({
            callbackURL: onboardingDestination,
            email: email.trim(),
            fetchOptions,
            lastName: lastNameParts.join(" ") || undefined,
            name: firstName,
            password,
          })
        : await authClient.signIn.email({
            callbackURL: destination,
            email: email.trim(),
            fetchOptions,
            password,
          });

      if (result.error) {
        setError(result.error.message ?? "Authentication failed. Check your details and try again.");
        return;
      }

      window.location.assign(isSignUp ? onboardingDestination : destination);
    } catch (requestError) {
      console.error("Failed to authenticate the user.", requestError);
      setError("We couldn't reach the sign-in service. Try again.");
    } finally {
      // A token works once, so every attempt needs a fresh one.
      setCaptchaToken(undefined);
      setCaptchaKey((key) => key + 1);
      setPending(false);
    }
  };

  return (
    <div>
      <h1 className={"text-2xl font-semibold tracking-tight"}>{isSignUp ? "Create Your Account" : "Welcome Back"}</h1>
      <p className={"mt-1.5 text-sm text-muted-foreground"}>
        {isSignUp ? "Buy services, or list your own." : "Sign in to continue to Initiate."}
      </p>

      <form className={"mt-8 flex flex-col gap-5"} onSubmit={submit}>
        {isSignUp && (
          <div className={"grid gap-2"}>
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              autoComplete="name"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
        )}
        <div className={"grid gap-2"}>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus={!isSignUp}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <div className={"grid gap-2"}>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            aria-describedby={isSignUp ? "password-hint" : undefined}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={8}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {isSignUp && (
            <p id="password-hint" className={"text-sm text-muted-foreground"}>
              Use at least 8 characters.
            </p>
          )}
        </div>
        <Turnstile key={captchaKey} onError={() => setCaptchaFailed(true)} onToken={handleToken} siteKey={siteKey} />
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <div className={"grid gap-2"}>
          <Button className="w-full" disabled={pending || !captchaToken} size={"lg"} type="submit">
            {pending && <Loader2 className="animate-spin motion-reduce:animate-none" />}
            {pending ? (isSignUp ? "Creating Account…" : "Signing In…") : isSignUp ? "Create Account" : "Sign In"}
          </Button>
          {!captchaToken && !pending && (
            <p className={"text-center text-sm text-muted-foreground"} role="status">
              {captchaFailed
                ? "The check that you're human didn't load. Reload the page, or turn off any blockers."
                : "Checking that you're human…"}
            </p>
          )}
          {isSignUp && (
            <p className={"text-center text-sm text-muted-foreground"}>
              By creating an account, you agree to the{" "}
              <a
                className="text-primary underline underline-offset-4 hover:no-underline"
                href="https://dennise.me/terms"
                rel="noopener"
                target="_blank"
              >
                Terms of Service
              </a>{" "}
              and{" "}
              <a
                className="text-primary underline underline-offset-4 hover:no-underline"
                href="https://dennise.me/privacy"
                rel="noopener"
                target="_blank"
              >
                Privacy Policy
              </a>
              .
            </p>
          )}
        </div>
      </form>

      <p className={"mt-8 border-t pt-4 text-sm text-muted-foreground"}>
        {isSignUp ? "Already have an account?" : "New to Initiate?"}
        <Button asChild variant="link" className="px-2">
          <PathLink href={alternateDestination}>{isSignUp ? "Sign In" : "Create an Account"}</PathLink>
        </Button>
      </p>
    </div>
  );
}
