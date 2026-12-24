import { redirect } from "@tanstack/react-router";

import { getSession } from "#/lib/auth/auth.functions";

/** Sends guests to sign in, then back to the page they asked for. Pass it as a route's `beforeLoad`. */
export async function requireSession({ location }: { location: { href: string } }) {
  const session = await getSession();
  if (!session) throw redirect({ href: `/auth?redirect=${encodeURIComponent(location.href)}` });
}
