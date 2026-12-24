import { createFileRoute, redirect } from "@tanstack/react-router";

/** Older links still point here, and the terms are now shared by every app. */
export const Route = createFileRoute("/terms/")({
  beforeLoad: () => {
    throw redirect({ href: "https://dennise.me/terms" });
  },
});
