import {
  BellIcon,
  BuildingIcon,
  LogInIcon,
  LogOutIcon,
  MessageCircleIcon,
  MoonIcon,
  SettingsIcon,
  ShoppingCartIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/lib/backend/client";
import { Organization } from "#/lib/backend/schema";
import Link from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";
import { useTheme } from "#/lib/providers/theme";
import userTypes from "#/lib/store/user-types";
import { cn, getLabel } from "#/lib/utils";

export default function AppProfile() {
  const { resolvedTheme, setTheme } = useTheme();
  const { user, signOut, organization, switchOrganization } = useSession();
  const backend = useBackend();

  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const initial = user ? user.firstName[0] : <UserIcon className="size-4" />;

  function handleSwitchOrganization(id: string) {
    switchOrganization(id);
  }

  useEffect(() => {
    if (!user) return;
    backend.user
      .getUserOrganizations()
      .then((organizations) => {
        setOrganizations(organizations);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message);
      });
  }, [user, organization, backend.user]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account Menu"
        className="grid size-10 place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <Avatar>
          <ImageWrapper src={user?.imageUrl} avatar />
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent className={"mt-4 w-60"} side={"left"} sideOffset={8}>
        <DropdownMenuLabel className={"p-0"}>
          <div className={"flex items-center gap-2 p-2 text-sm"}>
            <Avatar className={"size-8"}>
              <ImageWrapper src={user?.imageUrl ?? undefined} alt="" avatar />
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
            <div className={"grid flex-1"}>
              <div>{user ? user.fullName : "Guest"}</div>
              {user && <div className={"text-xs text-muted-foreground"}>{getLabel(userTypes, user.type)}</div>}
            </div>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />
        {user && (
          <>
            <DropdownMenuGroup>
              {organizations.length > 0 && (
                <>
                  {organization && (
                    <>
                      <DropdownMenuLabel className={"p-0"}>
                        <div className={"flex items-center gap-2 p-2 text-sm"}>
                          <Avatar className={"size-8"}>
                            <ImageWrapper src={organization.imageUrl} avatar />
                            <AvatarFallback>{organization.name[0]}</AvatarFallback>
                          </Avatar>
                          <div className={"grid flex-1"}>
                            <div>{organization.name}</div>
                            <div className={"text-xs text-muted-foreground"}>Current Organization</div>
                          </div>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {organizations.map((org) => (
                    <DropdownMenuItem
                      key={org.id}
                      className={cn(organization?.id === org.id && "bg-primary text-primary-foreground")}
                      onClick={() => handleSwitchOrganization(org.id)}
                    >
                      <BuildingIcon />
                      <span>{org.name}</span>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem asChild>
                <Link href={`/users/${user?.id}`}>
                  <UserIcon />
                  <span>My Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={"/messages"}>
                  <MessageCircleIcon />
                  <span>My Messages</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={"/manage/orders"}>
                  <ShoppingCartIcon />
                  <span>My Orders</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={"/manage/notifications"}>
                  <BellIcon />
                  <span>My Notifications</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href={"/about"}>
              <UsersIcon />
              <span>About Us</span>
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")}>
            {resolvedTheme === "light" ? <MoonIcon /> : <SunIcon />}
            <span>{resolvedTheme === "light" ? "Dark Mode" : "Light Mode"}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {user ? (
            <>
              <DropdownMenuItem asChild>
                <Link href={"/manage"}>
                  <SettingsIcon />
                  <span>Settings</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={signOut}>
                <LogOutIcon />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem asChild>
              <Link href={"/auth"}>
                <LogInIcon />
                <span>Sign In</span>
              </Link>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
