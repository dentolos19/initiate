import { getRouteApi } from "@tanstack/react-router";
import { ArrowRight, Loader2 } from "lucide-react";
import { type FormEvent, useState } from "react";

import { Turnstile } from "#/components/turnstile";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { authClient } from "#/lib/auth/auth";
import { getAuthDestination } from "#/lib/auth/redirect";
import Link, { useSearchParams } from "#/lib/navigation";

const authRoute = getRouteApi("/_standalone/auth");

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const { siteKey } = authRoute.useLoaderData();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [pending, setPending] = useState(false);

  const isSignUp = mode === "sign-up";
  const destination = getAuthDestination(searchParams.get("redirect"));
  const onboardingDestination = `/onboarding?redirect=${encodeURIComponent(destination)}`;
  const alternateDestination = `${isSignUp ? "/auth" : "/auth/new"}?redirect=${encodeURIComponent(destination)}`;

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
    <Card className="relative z-10 w-full max-w-md border-border/70 bg-background/90 shadow-2xl shadow-primary/10 backdrop-blur-xl">
      <CardHeader className="space-y-3 pb-5 text-center">
        <div className="font-heading mx-auto flex size-11 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
          I
        </div>
        <div>
          <CardTitle className="font-heading text-2xl">
            <h1>{isSignUp ? "Create Your Account" : "Welcome Back"}</h1>
          </CardTitle>
          <CardDescription className="mt-2">
            {isSignUp ? "Join the community and start building what matters." : "Sign in to continue to Initiate."}
          </CardDescription>
        </div>
      </CardHeader>
      <form onSubmit={submit}>
        <CardContent className="space-y-4">
          {isSignUp && (
            <div className="space-y-2">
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
          <div className="space-y-2">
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
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          <Turnstile key={captchaKey} onToken={setCaptchaToken} siteKey={siteKey} />
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button className="w-full" disabled={pending || !captchaToken} type="submit">
            {pending ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <>
                {isSignUp ? "Sign Up" : "Sign In"}
                <ArrowRight />
              </>
            )}
          </Button>
        </CardContent>
      </form>
      <CardFooter className="justify-center border-t border-border/60 pt-5 text-sm text-muted-foreground">
        {isSignUp ? "Already have an account?" : "New to Initiate?"}
        <Button asChild variant="link" className="px-2">
          <Link href={alternateDestination}>{isSignUp ? "Sign in" : "Create one"}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
