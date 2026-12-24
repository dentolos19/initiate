import { Link } from "@tanstack/react-router";
import {
  BellIcon,
  LogInIcon,
  LogOutIcon,
  MessageCircleIcon,
  MoonIcon,
  PackageIcon,
  SettingsIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useSession } from "#/components/providers/session";
import { useTheme } from "#/components/providers/theme";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/hooks/use-backend";
import { Organization } from "#/lib/client/schema";

export default function AppProfile() {
  const { resolvedTheme, setTheme } = useTheme();
  const { user, signOut, organization, switchOrganization } = useSession();
  const backend = useBackend();

  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const initial = user ? user.firstName[0] : <UserIcon className="size-4" />;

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
        className="grid size-10 place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:size-11"
      >
        <Avatar>
          <ImageWrapper src={user?.imageUrl} avatar />
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent className={"w-60"} align={"end"} sideOffset={8}>
        <DropdownMenuLabel className={"p-0"}>
          <div className={"flex items-center gap-2 p-2 text-sm"}>
            <Avatar className={"size-8"}>
              <ImageWrapper src={user?.imageUrl ?? undefined} alt="" avatar />
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
            <div className={"grid min-w-0 flex-1"}>
              <div className={"truncate"}>{user ? user.fullName : "Guest"}</div>
              {user?.email && <div className={"truncate text-xs text-muted-foreground"}>{user.email}</div>}
            </div>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />
        {user && (
          <>
            <DropdownMenuGroup>
              {organizations.length > 0 && (
                <>
                  <DropdownMenuLabel className={"text-xs text-muted-foreground"}>Organization</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={organization?.id} onValueChange={switchOrganization}>
                    {organizations.map((item) => (
                      <DropdownMenuRadioItem key={item.id} value={item.id}>
                        <span className={"truncate"}>{item.name}</span>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem asChild>
                <Link to="/users/$id" params={{ id: user?.id }}>
                  <UserIcon />
                  <span>My Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/messages">
                  <MessageCircleIcon />
                  <span>My Messages</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/manage/orders">
                  <PackageIcon />
                  <span>My Orders</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/manage/notifications">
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
            <Link to="/about">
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
                <Link to="/manage">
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
              <Link to="/auth">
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
