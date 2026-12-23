import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { getSession } from "#/lib/auth/auth.functions";
import { useParams, usePathname, useRouter, useSearchParams } from "#/lib/navigation";
import { useAdvisor } from "#/lib/providers/advisor";
import { cn } from "#/lib/utils";
import CallHistory from "#/routes/_platform/messages/-components/call-history";
import { MessagesContext } from "#/routes/_platform/messages/-components/messages-context";
import OrganizationRooms from "#/routes/_platform/messages/-components/organization-rooms";
import UserRooms from "#/routes/_platform/messages/-components/user-rooms";

export const Route = createFileRoute("/_platform/messages")({
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    if (!session) throw redirect({ href: `/auth?redirect=${encodeURIComponent(location.href)}` });
  },
  component: Layout,
});

function Layout() {
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { showAdvisorButton, hideAdvisorButton } = useAdvisor();

  const context = searchParams.get("context") || "personal";
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  function switchContext(context: "personal" | "organization" | "calls") {
    const params = new URLSearchParams(searchParams.toString());
    params.set("context", context);
    router.replace(`${pathname}?${params.toString()}`);
  }

  const refreshRooms = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    hideAdvisorButton();
    return () => {
      showAdvisorButton();
    };
  }, [hideAdvisorButton, showAdvisorButton]);

  return (
    <MessagesContext.Provider value={{ refreshRooms }}>
      <div className={"absolute inset-0 flex h-screen pt-16"}>
        <aside
          className={cn(
            "flex w-full flex-col overflow-hidden border-r bg-sidebar md:w-80",
            params.id && "max-md:hidden",
          )}
        >
          <div className={"flex-1 overflow-hidden"}>
            <Tabs
              className={"h-full gap-0"}
              value={context}
              onValueChange={(value) => switchContext(value as "personal" | "organization" | "calls")}
            >
              <TabsList className={"grid w-full grid-cols-3 rounded-none border-b bg-transparent"}>
                <TabsTrigger value={"personal"} className="flex items-center gap-2">
                  Personal
                </TabsTrigger>
                <TabsTrigger value={"organization"} className="flex items-center gap-2">
                  Organization
                </TabsTrigger>
                <TabsTrigger value={"calls"} className="flex items-center gap-2">
                  Call History
                </TabsTrigger>
              </TabsList>
              <TabsContent value={"personal"} className={"mt-0 flex-1 overflow-y-auto"}>
                <UserRooms key={`user-${refreshTrigger}`} />
              </TabsContent>
              <TabsContent value={"organization"} className={"mt-0 flex-1 overflow-y-auto"}>
                <OrganizationRooms key={`org-${refreshTrigger}`} />
              </TabsContent>
              <TabsContent value={"calls"} className={"mt-0 flex-1 overflow-y-auto"}>
                <CallHistory />
              </TabsContent>
            </Tabs>
          </div>
        </aside>
        <main
          className={cn("flex min-w-0 flex-1 flex-col overflow-hidden bg-background", !params.id && "max-md:hidden")}
        >
          <Outlet />
        </main>
      </div>
    </MessagesContext.Provider>
  );
}
