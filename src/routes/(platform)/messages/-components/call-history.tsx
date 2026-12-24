import { Link } from "@tanstack/react-router";
import { PhoneIcon, VideoIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Skeleton } from "#/components/ui/skeleton";
import useBackend from "#/hooks/use-backend";
import type { MessageRoom } from "#/lib/client/messages";
import type { RealtimeKitCallHistory } from "#/lib/client/realtimekit";
import { cn } from "#/lib/utils";
import { formatShortDate, getPersonName } from "#/routes/(platform)/messages/-components/rooms";

type Call = RealtimeKitCallHistory["calls"][number];

export default function CallHistory() {
  const backend = useBackend();
  const session = useSession();

  const [attempt, setAttempt] = useState(0);
  const [calls, setCalls] = useState<Call[]>();
  const [failed, setFailed] = useState(false);
  const [rooms, setRooms] = useState<Map<string, MessageRoom>>(new Map());

  useEffect(() => {
    let active = true;
    setFailed(false);

    const load = async () => {
      const history = await backend.realtimekit.getCallHistory();
      const roomIds = [...new Set(history.calls.flatMap((call) => call.messageRoomId ?? []))];
      const results = await Promise.allSettled(roomIds.map((id) => backend.messages.getRoom(id)));
      if (!active) return;
      setRooms(
        new Map(
          results.flatMap((result) =>
            result.status === "fulfilled" ? [[result.value.id, result.value] as const] : [],
          ),
        ),
      );
      setCalls(history.calls);
    };

    load().catch((error) => {
      console.error("Failed to load call history:", error);
      if (active) setFailed(true);
    });

    return () => {
      active = false;
    };
  }, [attempt, backend.messages, backend.realtimekit]);

  function getPeerName(call: Call) {
    const room = call.messageRoomId ? rooms.get(call.messageRoomId) : undefined;
    const user = room?.users?.find((participant) => participant.user.id !== session.user?.id)?.user;
    if (user) return getPersonName(user);

    const organization = room?.organizations?.find(
      (participant) => participant.organization.id !== session.organization?.id,
    )?.organization;
    if (organization) return organization.name;

    if (call.initiatorId !== session.user?.id) return getPersonName(call.initiator);
    const other = call.participants.find((participant) => participant.userId !== session.user?.id)?.user;
    return getPersonName(other ?? call.initiator);
  }

  if (failed) {
    return (
      <Empty title={"We couldn't load your calls."}>
        <Button variant={"outline"} onClick={() => setAttempt((value) => value + 1)}>
          Try Again
        </Button>
      </Empty>
    );
  }

  if (!calls) {
    return (
      <div aria-label={"Loading Calls"} role={"status"}>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className={"flex items-center gap-3 border-b px-4 py-3"}>
            <Skeleton className={"size-10 rounded-full"} />
            <Skeleton className={"h-4 w-1/2"} />
          </div>
        ))}
      </div>
    );
  }

  if (calls.length === 0) {
    return <Empty description={"Start one from a conversation."} title={"No Calls Yet"} />;
  }

  return (
    <ul>
      {calls.map((call) => {
        const outgoing = call.initiatorId === session.user?.id;
        const missed = call.type === "MISSED";
        const Icon = call.callType === "VIDEO" ? VideoIcon : PhoneIcon;
        const kind = call.callType === "VIDEO" ? "video call" : "voice call";
        const row = (
          <>
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full",
                missed ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground",
              )}
            >
              <Icon aria-hidden={"true"} className={"size-4"} />
            </span>
            <span className={"min-w-0 flex-1"}>
              <span className={"flex items-baseline justify-between gap-2"}>
                <span className={"truncate text-sm font-medium"}>{getPeerName(call)}</span>
                <time className={"shrink-0 text-xs text-muted-foreground"} dateTime={call.startedAt}>
                  {formatShortDate(call.startedAt)}
                </time>
              </span>
              <span className={cn("mt-0.5 block text-sm", missed ? "text-destructive" : "text-muted-foreground")}>
                {missed ? (outgoing ? "Unanswered" : "Missed") : outgoing ? "Outgoing" : "Incoming"} {kind}
              </span>
            </span>
          </>
        );

        return (
          <li key={call.id} className={"border-b"}>
            {call.messageRoomId && rooms.has(call.messageRoomId) ? (
              <Link
                className={
                  "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
                }
                to="/messages/$id"
                params={{ id: call.messageRoomId }}
                search={{ context: "calls" }}
              >
                {row}
              </Link>
            ) : (
              <div className={"flex items-center gap-3 px-4 py-3"}>{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
