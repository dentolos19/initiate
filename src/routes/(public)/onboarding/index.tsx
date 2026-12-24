import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";

import Loading from "#/components/loading";
import { useSession } from "#/components/providers/session";
import StandaloneFrame from "#/components/standalone-frame";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import useSearchParams from "#/hooks/use-search-params";
import { getSession } from "#/lib/auth/auth.functions";
import { getAuthDestination } from "#/lib/auth/redirect";
import ProfileOnboarding from "#/routes/(public)/onboarding/-components/profile-onboarding";

export const Route = createFileRoute("/(public)/onboarding/")({
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    if (!session) throw redirect({ href: `/auth?redirect=${encodeURIComponent(location.href)}` });
  },
  component: Page,
});

function Page() {
  const session = useSession();
  const navigate = useNavigate();
  const searchParams = useSearchParams();
  const destination = getAuthDestination(searchParams.get("redirect"));

  if (session.loading) return <Loading />;

  if (!session.user) {
    return (
      <Empty description={"Sign in again to finish setting up."} page title={"We couldn't load your account."}>
        <Button asChild>
          <Link to="/auth">Sign In</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <StandaloneFrame>
      <ProfileOnboarding onNext={() => navigate({ href: destination, replace: true })} />
    </StandaloneFrame>
  );
}
