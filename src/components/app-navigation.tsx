import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { BellIcon, MenuIcon, MessageCircleIcon, PackageIcon, SearchIcon } from "lucide-react";
import { type ComponentProps, type FormEvent, useState } from "react";

import AppProfile from "#/components/app-profile";
import LogoTitle from "#/components/logo-title";
import PathLink from "#/components/path-link";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "#/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "#/components/ui/tooltip";
import useSearchParams from "#/hooks/use-search-params";
import { cn } from "#/lib/utils";

const pages = [
  { name: "Market", url: "/market" },
  { name: "Community", url: "/community" },
  { name: "Resources", url: "/resources" },
];

const shortcuts = [
  { icon: MessageCircleIcon, name: "Messages", url: "/messages" },
  { icon: PackageIcon, name: "Orders", url: "/manage/orders" },
  { icon: BellIcon, name: "Notifications", url: "/manage/notifications" },
];

export default function AppNavigation({ className, ...props }: ComponentProps<"header">) {
  const navigate = useNavigate();
  const searchParams = useSearchParams();
  const pathname = useLocation({ select: (location) => location.pathname });
  const { loading, user } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  const query = pathname.startsWith("/search") ? (searchParams.get("query") ?? "") : "";

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("query") ?? "").trim();
    if (query) navigate({ to: "/search", search: { query } });
  }

  function getCurrent(url: string) {
    return pathname.startsWith(url) ? ("page" as const) : undefined;
  }

  return (
    <header
      className={cn("flex h-16 items-center gap-2 border-b bg-background px-3 shadow-xs md:gap-4 md:px-5", className)}
      {...props}
    >
      {/* Phones */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetTrigger asChild>
          <Button aria-label={"Open Navigation"} className={"md:hidden"} size={"icon"} variant={"ghost"}>
            <MenuIcon className={"size-5"} />
          </Button>
        </SheetTrigger>
        <SheetContent side={"left"}>
          <SheetHeader>
            <SheetTitle>
              <LogoTitle className={"h-6 w-auto"} />
            </SheetTitle>
            <SheetDescription>Services, community, and resources.</SheetDescription>
          </SheetHeader>
          <nav aria-label={"Main"} className={"flex flex-col gap-1 px-3"}>
            {[{ name: "Home", url: "/" }, ...pages, ...(user ? shortcuts : [])].map((item) => (
              <Button
                key={item.url}
                asChild
                className={"justify-start aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"}
                variant={"ghost"}
              >
                <PathLink
                  aria-current={item.url === "/" ? (pathname === "/" ? "page" : undefined) : getCurrent(item.url)}
                  href={item.url}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.name}
                </PathLink>
              </Button>
            ))}
          </nav>
        </SheetContent>
      </Sheet>

      {/* Larger Screens */}
      <div className={"flex shrink-0 items-center gap-2 max-md:hidden lg:flex-1 lg:gap-4"}>
        <Link
          aria-label={"Initiate Home"}
          className={
            "shrink-0 rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          }
          to="/"
        >
          <img className={"size-10 object-contain dark:hidden"} src={"/assets/logo-dark.svg"} alt={""} />
          <img className={"hidden size-10 object-contain dark:block"} src={"/assets/logo-light.svg"} alt={""} />
        </Link>
        <nav aria-label={"Main"} className={"flex gap-1"}>
          {pages.map((item) => (
            <Button
              key={item.url}
              asChild
              className={"aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"}
              variant={"ghost"}
            >
              <PathLink aria-current={getCurrent(item.url)} href={item.url}>
                {item.name}
              </PathLink>
            </Button>
          ))}
        </nav>
      </div>

      <form
        className={"relative min-w-0 flex-1 md:max-w-xl"}
        aria-label={"Search Initiate"}
        role={"search"}
        onSubmit={handleSearch}
      >
        <SearchIcon
          aria-hidden={"true"}
          className={"pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"}
        />
        <Input
          key={query}
          aria-label={"Search Initiate"}
          className={"pl-9 text-ellipsis"}
          defaultValue={query}
          enterKeyHint={"search"}
          name={"query"}
          placeholder={"Search…"}
          type={"search"}
        />
      </form>

      <div className={"flex shrink-0 items-center justify-end gap-1 md:min-w-40 lg:flex-1"}>
        {user &&
          shortcuts.map((item) => (
            <Tooltip key={item.url}>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  className={"aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground max-md:hidden"}
                  size={"icon"}
                  variant={"ghost"}
                >
                  <PathLink aria-current={getCurrent(item.url)} aria-label={item.name} href={item.url}>
                    <item.icon />
                  </PathLink>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{item.name}</TooltipContent>
            </Tooltip>
          ))}
        {!user && !loading && (
          <Button asChild className={"max-[22rem]:hidden"} size={"sm"}>
            <Link to="/auth">Sign In</Link>
          </Button>
        )}
        <AppProfile />
      </div>
    </header>
  );
}
