import { createFileRoute, Outlet, redirect, useLocation, useNavigate, useParams } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { useAdvisor } from "#/components/providers/advisor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useSearchParams from "#/hooks/use-search-params";
import { getSession } from "#/lib/auth/auth.functions";
import { cn } from "#/lib/utils";
import CallHistory from "#/routes/(platform)/messages/-components/call-history";
import { MessagesContext } from "#/routes/(platform)/messages/-components/messages-context";
import RoomList from "#/routes/(platform)/messages/-components/room-list";

export const Route = createFileRoute("/(platform)/messages")({
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    if (!session) throw redirect({ href: `/auth?redirect=${encodeURIComponent(location.href)}` });
  },
  component: Layout,
});

function Layout() {
  const navigate = useNavigate();
  const params = useParams({ strict: false });
  const pathname = useLocation({ select: (location) => location.pathname });
  const searchParams = useSearchParams();
  const { showAdvisorButton, hideAdvisorButton } = useAdvisor();

  const context = searchParams.get("context") || "personal";
  const [roomsVersion, setRoomsVersion] = useState(0);

  function switchContext(context: "personal" | "organization" | "calls") {
    const params = new URLSearchParams(searchParams.toString());
    params.set("context", context);
    navigate({ href: `${pathname}?${params.toString()}`, replace: true });
  }

  const refreshRooms = useCallback(() => {
    setRoomsVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    hideAdvisorButton();
    return () => {
      showAdvisorButton();
    };
  }, [hideAdvisorButton, showAdvisorButton]);

  // An open conversation brings its own page heading.
  const Heading = params.id ? "h2" : "h1";

  return (
    <MessagesContext.Provider value={{ refreshRooms }}>
      <div className={"absolute inset-0 flex h-screen pt-16"}>
        <aside className={cn("flex w-full flex-col overflow-hidden border-r md:w-80", params.id && "max-md:hidden")}>
          <Tabs
            className={"min-h-0 flex-1 gap-0"}
            value={context}
            onValueChange={(value) => switchContext(value as "personal" | "organization" | "calls")}
          >
            <div className={"border-b pt-4"}>
              <Heading className={"px-4 text-lg font-semibold tracking-tight"}>Messages</Heading>
              <TabsList className={"mt-1 border-b-0 px-4 sm:px-4"} variant={"line"}>
                <TabsTrigger value={"personal"}>Personal</TabsTrigger>
                <TabsTrigger value={"organization"}>Organization</TabsTrigger>
                <TabsTrigger value={"calls"}>Calls</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value={"personal"} className={"min-h-0 overflow-y-auto"}>
              <RoomList context={"personal"} version={roomsVersion} />
            </TabsContent>
            <TabsContent value={"organization"} className={"min-h-0 overflow-y-auto"}>
              <RoomList context={"organization"} version={roomsVersion} />
            </TabsContent>
            <TabsContent value={"calls"} className={"min-h-0 overflow-y-auto"}>
              <CallHistory />
            </TabsContent>
          </Tabs>
        </aside>
        <div
          className={cn("flex min-w-0 flex-1 flex-col overflow-hidden bg-background", !params.id && "max-md:hidden")}
        >
          <Outlet />
        </div>
      </div>
    </MessagesContext.Provider>
  );
}
