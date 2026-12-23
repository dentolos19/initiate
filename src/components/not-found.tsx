import { Link } from "@tanstack/react-router";

import LogoTitle from "#/components/logo-title";
import { Button } from "#/components/ui/button";

export default function NotFound() {
  return (
    <section className={"grid min-h-[60dvh] place-items-center bg-background p-6 text-center text-foreground"}>
      <meta name={"robots"} content={"noindex"} />
      <div className={"max-w-md"}>
        <LogoTitle className={"mx-auto h-10 w-auto"} />
        <p className={"mt-10 text-sm font-medium text-muted-foreground"}>404 · Page Not Found</p>
        <h1 className={"mt-3 text-4xl font-semibold tracking-tight text-balance"}>
          This Path Has Not Been Initiated Yet
        </h1>
        <p className={"mt-4 text-pretty text-muted-foreground"}>
          Return home to continue discovering people, services, and opportunities.
        </p>
        <Button className={"mt-8"} asChild>
          <Link to={"/"}>Home</Link>
        </Button>
      </div>
    </section>
  );
}
