import { createFileRoute } from "@tanstack/react-router";

import { AuthForm } from "#/components/auth-form";
import StandaloneFrame from "#/components/standalone-frame";

export const Route = createFileRoute("/_standalone/auth/new/")({ component: Page });

function Page() {
  return (
    <StandaloneFrame>
      <AuthForm mode="sign-up" />
    </StandaloneFrame>
  );
}
