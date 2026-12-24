import { Link } from "@tanstack/react-router";
import { ComponentProps } from "react";

import ImageWrapper from "#/components/ui/wrappers/image";
import { User } from "#/lib/client/schema";
import { cn, formatCount } from "#/lib/utils";

export default function UserCard(props: ComponentProps<"div"> & { data: User }) {
  const user = props.data;
  return (
    <Link
      className={cn(
        "flex min-w-0 items-center gap-4 rounded-lg border bg-card p-4 transition-colors hover:border-primary hover:bg-accent/40",
        props.className,
      )}
      to="/users/$id"
      params={{ id: user.id }}
    >
      <ImageWrapper className={"size-14 shrink-0 rounded-full border"} src={user.imageUrl} alt={user.fullName} />
      <div className={"min-w-0"}>
        <h3 className={"truncate font-semibold"}>{user.fullName}</h3>
        {user.tagline && <p className={"truncate text-sm text-muted-foreground"}>{user.tagline}</p>}
        <p className={"mt-1 text-xs text-muted-foreground"}>{formatCount(user.followers, "follower")}</p>
      </div>
    </Link>
  );
}
