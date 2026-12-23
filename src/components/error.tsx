import { type ErrorComponentProps, Link, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { Button } from "#/components/ui/button";

// The root route also shows this page, outside the app's providers, so it uses none of them.
export default function ErrorOccurred({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
  }, [error]);

  function handleRetry() {
    void router.invalidate();
    reset();
  }

  return (
    <section className={"grid min-h-[60dvh] place-items-center bg-background p-6 text-center text-foreground"}>
      <div className={"max-w-md"}>
        <h1 className={"text-3xl font-semibold tracking-tight text-balance"}>Something Went Wrong</h1>
        <p className={"mt-4 text-pretty text-muted-foreground"}>
          {import.meta.env.DEV && error instanceof Error
            ? error.message
            : "An unexpected error occurred. Please try again."}
        </p>
        <div className={"mt-8 flex justify-center gap-2"}>
          <Button onClick={handleRetry}>Try Again</Button>
          <Button variant={"outline"} asChild>
            <Link to={"/"}>Home</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
