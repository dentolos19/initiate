import { createFileRoute, Link, Outlet, redirect, useLocation } from "@tanstack/react-router";
import {
  AppWindowIcon,
  BarChart3Icon,
  BellIcon,
  BookmarkIcon,
  BuildingIcon,
  ChevronRightIcon,
  CoinsIcon,
  CommandIcon,
  LayoutDashboardIcon,
  MailIcon,
  PanelLeftIcon,
  PlusIcon,
  ScrollTextIcon,
  ShoppingCartIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { PropsWithChildren } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import PathLink from "#/components/path-link";
import { useSession } from "#/components/providers/session";
import SectionMenu from "#/components/section-menu";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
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
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/hooks/use-backend";
import { useIsMobile } from "#/hooks/use-mobile";
import { getSession } from "#/lib/auth/auth.functions";
import { Organization } from "#/lib/client/schema";

const userLinks = [
  {
    icon: UserIcon,
    name: "My Profile",
    url: "/manage",
  },
  {
    icon: BellIcon,
    name: "My Notifications",
    url: "/manage/notifications",
  },
  {
    icon: BookmarkIcon,
    name: "My Bookmarks",
    url: "/manage/bookmarks",
  },
  {
    icon: ShoppingCartIcon,
    name: "My Orders",
    url: "/manage/orders",
  },
  {
    icon: CoinsIcon,
    name: "My Invoices",
    url: "/manage/invoices",
  },
];

const organizationLinks = [
  {
    icon: BuildingIcon,
    name: "Manage Organization",
    url: "/manage/organization",
  },
  {
    icon: BarChart3Icon,
    name: "Transaction Analytics",
    url: "/manage/organization/analytics",
  },
  {
    icon: UsersIcon,
    name: "Manage Members",
    url: "/manage/organization/members",
  },
  {
    icon: AppWindowIcon,
    name: "Manage Services",
    url: "/manage/organization/services",
  },
  {
    icon: ShoppingCartIcon,
    name: "Manage Orders",
    url: "/manage/organization/orders",
  },
];

const platformLinks = [
  {
    icon: LayoutDashboardIcon,
    name: "Platform Analytics",
    url: "/manage/platform",
  },
  {
    icon: ScrollTextIcon,
    name: "Manage Resources",
    url: "/manage/platform/resources",
  },
  {
    icon: MailIcon,
    name: "Email Preferences",
    url: "/manage/platform/email",
  },
  {
    icon: CommandIcon,
    name: "Developer Controls",
    url: "/manage/platform/development",
  },
];

function NestedLayout(props: PropsWithChildren) {
  const backend = useBackend();
  const session = useSession();
  const pathname = useLocation({ select: (location) => location.pathname });
  const { toggleSidebar } = useSidebar();

  const isMobile = useIsMobile();

  const [organizations, setOrganizations] = useState<Organization[]>([]);

  // The longest match wins, so an order's page still marks "My Orders" in the menu.
  const active = [...userLinks, ...organizationLinks, ...platformLinks]
    .filter((item) => pathname === item.url || pathname.startsWith(`${item.url}/`))
    .toSorted((a, b) => b.url.length - a.url.length)[0];

  useEffect(() => {
    if (!session.user) return;
    backend.user
      .getUserOrganizations()
      .then((organizations) => {
        setOrganizations(organizations);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message);
      });
  }, [session.user, session.organization, backend.user]);

  if (session.loading) {
    return <Loading />;
  }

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
            <SidebarGroupLabel>User</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {userLinks.map((item) => (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton tooltip={item.name} isActive={item === active} asChild>
                      <PathLink href={item.url}>
                        <item.icon />
                        <span>{item.name}</span>
                      </PathLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {session.organization && (
            <SidebarGroup>
              <SidebarGroupLabel>Organization</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {organizationLinks.map((item) => (
                    <SidebarMenuItem key={item.name}>
                      <SidebarMenuButton tooltip={item.name} isActive={item === active} asChild>
                        <PathLink href={item.url}>
                          <item.icon />
                          <span>{item.name}</span>
                        </PathLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}
          {session.user?.type === "admin" && (
            <SidebarGroup>
              <SidebarGroupLabel>Platform</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {platformLinks.map((item) => (
                    <SidebarMenuItem key={item.name}>
                      <SidebarMenuButton tooltip={item.name} isActive={item === active} asChild>
                        <PathLink href={item.url}>
                          <item.icon />
                          <span>{item.name}</span>
                        </PathLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            {session.organization ? (
              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton size={"lg"}>
                      <Avatar className={"size-8 rounded-md"}>
                        <ImageWrapper src={session.organization?.imageUrl} avatar />
                        <AvatarFallback>{session.organization.name[0]}</AvatarFallback>
                      </Avatar>
                      <div className={"truncate font-medium"}>{session.organization.name}</div>
                      <ChevronRightIcon className={"ml-auto size-4"} />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className={"w-50"}
                    side={isMobile ? "top" : "right"}
                    align={isMobile ? "start" : "end"}
                  >
                    <DropdownMenuGroup>
                      <DropdownMenuItem asChild>
                        <Link to="/manage/organization/new">
                          <PlusIcon />
                          <span>New Organization</span>
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup value={session.organization.id} onValueChange={session.switchOrganization}>
                      {organizations.map((organization) => (
                        <DropdownMenuRadioItem key={organization.id} value={organization.id}>
                          {organization.name}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            ) : (
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link to="/manage/organization/new">
                    <BuildingIcon />
                    <span>Create Organization</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <div className={"flex min-w-0 flex-1 flex-col"}>
        <SectionMenu label={active?.name ?? "Manage"} />
        {props.children}
      </div>
    </>
  );
}

export const Route = createFileRoute("/(platform)/manage")({
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    if (!session) throw redirect({ href: `/auth?redirect=${encodeURIComponent(location.href)}` });
  },
  component: RouteLayout,
});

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
