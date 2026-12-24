import { createFileRoute, Outlet } from "@tanstack/react-router";
import {
  BookmarkIcon,
  CalendarIcon,
  ClockIcon,
  FlameIcon,
  MessageCircleWarningIcon,
  PanelLeftIcon,
  TagIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { PropsWithChildren } from "react";

import { useSession } from "#/components/providers/session";
import SectionMenu from "#/components/section-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from "#/components/ui/sidebar";
import useBackend from "#/hooks/use-backend";
import { useStateUrl } from "#/hooks/use-state-url";
import Link, { usePathname } from "#/lib/navigation";

function NestedLayout(props: PropsWithChildren) {
  const session = useSession();
  const pathname = usePathname();
  const backend = useBackend();
  const { toggleSidebar } = useSidebar();
  const [topics, setTopics] = useState<string[]>([]);

  const [currentTopic] = useStateUrl("topic", "");
  const [currentSort] = useStateUrl("sort", "latest");

  const isFeed = pathname.replace(/\/$/, "") === "/community";
  const isEvents = pathname.startsWith("/community/events");
  const isProblems = pathname.startsWith("/community/problems");
  const label = !isFeed
    ? isEvents
      ? "Events"
      : isProblems
        ? "Problems"
        : "Community"
    : currentTopic || { following: "Following", trending: "Trending" }[currentSort] || "Latest";

  useEffect(() => {
    const loadTopics = async () => {
      try {
        const topTopics = await backend.community.getTopTopics();
        setTopics(topTopics);
      } catch (error) {
        console.error("Failed to load topics:", error);
      }
    };

    loadTopics();
  }, [backend.community]);

  return (
    <>
      <Sidebar className={"mt-16 h-[calc(100dvh-4rem-var(--concept-notice-height))]"} collapsible={"icon"}>
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={toggleSidebar}>
                <PanelLeftIcon />
                <span>Toggle Sidebar</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Feeds</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    tooltip={"Latest"}
                    isActive={isFeed && !currentTopic && currentSort === "latest"}
                  >
                    <Link href={"/community"}>
                      <ClockIcon />
                      <span>Latest</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    tooltip={"Trending"}
                    isActive={isFeed && !currentTopic && currentSort === "trending"}
                  >
                    <Link href={"/community?sort=trending"}>
                      <FlameIcon />
                      <span>Trending</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {session.user && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      tooltip={"Following"}
                      isActive={isFeed && !currentTopic && currentSort === "following"}
                    >
                      <Link href={"/community?sort=following"}>
                        <BookmarkIcon />
                        <span>Following</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Categories</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip={"Events"} isActive={isEvents} asChild>
                    <Link href={"/community/events"}>
                      <CalendarIcon />
                      <span>Events</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip={"Problems"} isActive={isProblems} asChild>
                    <Link href={"/community/problems"}>
                      <MessageCircleWarningIcon />
                      <span>Problems</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Topics</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {topics.map((topic) => (
                  <SidebarMenuItem key={topic}>
                    <SidebarMenuButton tooltip={topic} asChild isActive={isFeed && currentTopic === topic}>
                      <Link href={`/community?topic=${encodeURIComponent(topic)}`}>
                        <TagIcon />
                        <span>{topic}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <div className={"flex min-w-0 flex-1 flex-col"}>
        <SectionMenu label={label} />
        {props.children}
      </div>
    </>
  );
}

export const Route = createFileRoute("/(platform)/community")({ component: RouteLayout });

function RouteLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
function Layout(props: PropsWithChildren) {
  return (
    <SidebarProvider className={"size-full min-h-0"}>
      <NestedLayout {...props} />
    </SidebarProvider>
  );
}
