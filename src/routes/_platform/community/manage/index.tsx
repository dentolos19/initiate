import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_platform/community/manage/")({ component: Page });

function Page() {
  return (
    <div className="my-20 text-center">
      <h1 className="text-lg font-medium">Your Posts</h1>
      <p className="mt-2 text-sm text-muted-foreground">Coming soon.</p>
    </div>
  );
}
