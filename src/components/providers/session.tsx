import { useNavigate } from "@tanstack/react-router";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";

import useBackend from "#/hooks/use-backend";
import { authClient } from "#/lib/auth/auth";
import { Organization, User } from "#/lib/client/schema";

const SessionContext = createContext<{
  loading: boolean;
  user: User | null;
  organization: Organization | null;
  refreshUser: () => Promise<void>;
  refreshOrganization: () => Promise<void>;
  switchOrganization: (id: string) => void;
  signOut: () => Promise<void>;
}>({
  loading: true,
  user: null,
  organization: null,
  refreshUser: async () => {},
  refreshOrganization: async () => {},
  switchOrganization: async (_id: string) => {},
  signOut: async () => {},
});

export function useSession() {
  return useContext(SessionContext);
}

/** Returns a check for actions that need an account. It sends guests to sign in, then back to this page. */
export function useRequireUser() {
  const { user } = useSession();
  const navigate = useNavigate();

  return () => {
    if (user) return true;
    const { hash, pathname, search } = window.location;
    navigate({ href: `/auth?redirect=${encodeURIComponent(`${pathname}${search}${hash}`)}` });
    return false;
  };
}

export default function SessionProvider(props: { children?: ReactNode }) {
  const backend = useBackend();

  const { data: authSession, isPending: sessionPending } = authClient.useSession();

  const activeOrganizationId = authSession?.session.activeOrganizationId;
  const userId = authSession?.user.id;

  const [loadedKey, setLoadedKey] = useState<string>();
  const [user, setUser] = useState<User | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const sessionKey = `${userId ?? ""}:${activeOrganizationId ?? ""}`;
  const loading = sessionPending || loadedKey !== sessionKey;

  const loadUser = useCallback(async () => {
    if (!userId) return null;
    return backend.user.getUser();
  }, [backend.user, userId]);

  const loadOrganization = useCallback(async () => {
    if (!activeOrganizationId) return null;
    return backend.organization.getOrganization(activeOrganizationId);
  }, [activeOrganizationId, backend.organization]);

  const refreshUser = useCallback(async () => {
    setUser(await loadUser());
  }, [loadUser]);

  const refreshOrganization = useCallback(async () => {
    setOrganization(await loadOrganization());
  }, [loadOrganization]);

  function switchOrganization(id: string) {
    if (organization?.id === id) return;
    void authClient.organization.setActive({ organizationId: id });
  }

  async function signOut() {
    await authClient.signOut();
    window.location.assign("/");
  }

  useEffect(() => {
    if (sessionPending) return;
    let active = true;

    void Promise.allSettled([loadUser(), loadOrganization()]).then(([userResult, organizationResult]) => {
      if (!active) return;
      if (userResult.status === "rejected") {
        console.error("Failed to refresh the user session.", userResult.reason);
      }
      if (organizationResult.status === "rejected") {
        console.error("Failed to refresh the organization session.", organizationResult.reason);
      }

      setUser(userResult.status === "fulfilled" ? userResult.value : null);
      setOrganization(organizationResult.status === "fulfilled" ? organizationResult.value : null);
      setLoadedKey(sessionKey);
    });

    return () => {
      active = false;
    };
  }, [loadOrganization, loadUser, sessionKey, sessionPending]);

  return (
    <SessionContext.Provider
      value={{
        loading,
        user,
        organization,
        refreshUser,
        refreshOrganization,
        switchOrganization,
        signOut,
      }}
    >
      {props.children}
    </SessionContext.Provider>
  );
}
