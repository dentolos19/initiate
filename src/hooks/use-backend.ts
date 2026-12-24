import { useMemo } from "react";

import { authClient } from "#/lib/auth/auth";
import { createClient } from "#/lib/client/client";

export default function useBackend() {
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId;
  const userId = session?.user.id;

  // A new client for another person makes every page load its data again.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => createClient(organizationId), [organizationId, userId]);
}
