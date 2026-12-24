import { createFileRoute } from "@tanstack/react-router";

import StandaloneFrame from "#/components/standalone-frame";
import { pageHead } from "#/lib/seo";
import { AuthForm } from "#/routes/(public)/auth/-components/auth-form";

export const Route = createFileRoute("/(public)/auth/new/")({ component: Page, head: () => pageHead("Sign Up") });

function Page() {
  return (
    <StandaloneFrame>
      <AuthForm mode="sign-up" />
    </StandaloneFrame>
  );
}
