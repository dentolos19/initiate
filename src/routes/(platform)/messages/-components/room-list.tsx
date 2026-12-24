import { Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import PathLink from "#/components/path-link";
import { useSession } from "#/components/providers/session";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Skeleton } from "#/components/ui/skeleton";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/hooks/use-backend";
import { MessageRoom } from "#/lib/client/messages";
import { formatShortDate, getRoomPeer } from "#/routes/(platform)/messages/-components/rooms";

function getPreview(message: NonNullable<MessageRoom["messages"]>[number] | undefined, isMine: boolean) {
  if (!message) return "No messages yet";
  const files = message.attachments.length;
  const text = message.content?.trim() || (files === 1 ? "Sent a file" : `Sent ${files} files`);
  return isMine ? `You: ${text}` : text;
}

/** Lists conversations, newest first. `version` changes when a message arrives, and the list updates in place. */
export default function RoomList(props: { context: "organization" | "personal"; version: number }) {
  const { context, version } = props;
  const backend = useBackend();
  const params = useParams({ strict: false });
  const session = useSession();

  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [rooms, setRooms] = useState<MessageRoom[]>();

  useEffect(() => {
    let active = true;
    const request =
      context === "organization" ? backend.messages.getOrganizationRooms() : backend.messages.getUserRooms();
    request
      .then((found) => {
        if (!active) return;
        const latest = (room: MessageRoom) => room.messages?.[0]?.createdAt ?? "";
        const unique = [...new Map(found.map((room) => [room.id, room])).values()];
        setRooms(unique.sort((a, b) => latest(b).localeCompare(latest(a))));
        setFailed(false);
      })
      .catch((error: unknown) => {
        console.error("Failed to load conversations:", error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt, backend.messages, context, version]);

  if (failed && !rooms) {
    return (
      <Empty title={"We couldn't load your conversations."}>
        <Button variant={"outline"} onClick={() => setAttempt((value) => value + 1)}>
          Try Again
        </Button>
      </Empty>
    );
  }

  if (!rooms) {
    return (
      <div aria-label={"Loading Conversations"} role={"status"}>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={"flex items-center gap-3 border-b px-4 py-3"}>
            <Skeleton className={"size-10 rounded-full"} />
            <div className={"flex-1 space-y-2"}>
              <Skeleton className={"h-4 w-1/2"} />
              <Skeleton className={"h-3 w-4/5"} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (rooms.length === 0) {
    return context === "organization" ? (
      <Empty
        description={
          session.organization
            ? "Messages that buyers send to your organization appear here."
            : "Create or join an organization to receive messages from buyers."
        }
        title={"No Organization Messages"}
      />
    ) : (
      <Empty description={"Open a service and message its provider to start one."} title={"No Conversations Yet"}>
        <Button asChild variant={"outline"}>
          <Link to="/market">Browse Services</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <ul>
      {rooms.map((room) => {
        const peer = getRoomPeer(room, context, session.user?.id);
        const latest = room.messages?.[0];

        return (
          <li key={room.id} className={"border-b"}>
            <PathLink
              aria-current={room.id === params.id ? "page" : undefined}
              className={
                "group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset aria-[current=page]:bg-accent"
              }
              href={
                context === "organization"
                  ? `/messages/${room.id}?act=organization&context=organization`
                  : `/messages/${room.id}`
              }
            >
              <Avatar className={"size-10"}>
                <ImageWrapper avatar src={peer.imageUrl} />
                <AvatarFallback>{peer.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className={"min-w-0 flex-1"}>
                <span className={"flex items-baseline justify-between gap-2"}>
                  <span className={"truncate text-sm font-medium"}>{peer.name}</span>
                  {latest && (
                    <time
                      className={
                        "shrink-0 text-xs text-muted-foreground group-aria-[current=page]:text-accent-foreground"
                      }
                      dateTime={latest.createdAt}
                    >
                      {formatShortDate(latest.createdAt)}
                    </time>
                  )}
                </span>
                <span
                  className={
                    "mt-0.5 block truncate text-sm text-muted-foreground group-aria-[current=page]:text-accent-foreground"
                  }
                >
                  {getPreview(latest, latest?.userId === session.user?.id)}
                </span>
              </span>
            </PathLink>
          </li>
        );
      })}
    </ul>
  );
}
