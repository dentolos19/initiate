import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_platform/community/events/")({ component: Page });

function Page() {
  return (
    <div className="my-20 text-center">
      <h1 className="text-lg font-medium">Events</h1>
      <p className="mt-2 text-sm text-muted-foreground">Coming soon.</p>
    </div>
  );
}
