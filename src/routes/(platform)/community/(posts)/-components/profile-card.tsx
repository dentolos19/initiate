import { Link } from "@tanstack/react-router";

import { useSession } from "#/components/providers/session";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import { Button } from "#/components/ui/button";
import ImageWrapper from "#/components/ui/wrappers/image";
import { formatCount } from "#/lib/utils";

export default function ProfileCard() {
  const { loading, user } = useSession();

  if (loading) return null;

  if (!user) {
    return (
      <section className={"border-b p-5"}>
        <h2 className={"font-semibold"}>Join the Conversation</h2>
        <p className={"mt-1 text-sm text-muted-foreground"}>Sign in to post, comment, and follow topics.</p>
        <Button className={"mt-4 w-full"} variant={"outline"} asChild>
          <Link to="/auth" search={{ redirect: "/community" }}>
            Sign In
          </Link>
        </Button>
      </section>
    );
  }

  return (
    <section className={"border-b p-5"} aria-label={"Your Profile"}>
      <div className={"flex items-center gap-3"}>
        <Avatar className={"size-10"}>
          <ImageWrapper src={user.imageUrl} avatar />
          <AvatarFallback>{user.firstName[0]}</AvatarFallback>
        </Avatar>
        <div className={"min-w-0"}>
          <p className={"truncate font-semibold"}>{user.fullName}</p>
          <p className={"text-sm text-muted-foreground"}>
            {formatCount(user.followers, "follower")}, {user.following.toLocaleString("en-US")} following
          </p>
        </div>
      </div>
      <div className={"mt-4 grid grid-cols-2 gap-2"}>
        <Button variant={"outline"} asChild>
          <Link to="/users/$id" params={{ id: user.id }}>
            View Profile
          </Link>
        </Button>
        <Button variant={"outline"} asChild>
          <Link to="/manage">Edit Profile</Link>
        </Button>
      </div>
    </section>
  );
}
