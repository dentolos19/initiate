import { useEffect, useState } from "react";
import { toast } from "sonner";

import LoadingSpinner from "#/components/loading-spinner";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import useBackend from "#/lib/backend/client";
import { MessageRoom } from "#/lib/backend/connectors/messages";
import Link, { useParams } from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";
import { cn } from "#/lib/utils";

export default function UserRooms() {
  const backend = useBackend();
  const params = useParams();
  const session = useSession();
  const [rooms, setRooms] = useState<MessageRoom[]>([]);
  const [loading, setLoading] = useState(true);

  const id = params.id;

  useEffect(() => {
    backend.messages
      .getUserRooms()
      .then((fetchedRooms) => {
        // Remove duplicates and sort by latest message
        const uniqueRooms = fetchedRooms.filter(
          (room, index, self) => index === self.findIndex((r) => r.id === room.id),
        );

        // Sort rooms by latest message timestamp
        const sortedRooms = uniqueRooms.sort((a, b) => {
          const aLatest = a.messages?.[0]?.createdAt || "1970-01-01T00:00:00Z";
          const bLatest = b.messages?.[0]?.createdAt || "1970-01-01T00:00:00Z";
          return new Date(bLatest).getTime() - new Date(aLatest).getTime();
        });

        setRooms(sortedRooms);
      })
      .catch((error: unknown) => {
        console.error("Failed to load conversations:", error);
        toast.error("Failed to load conversations.");
      })
      .finally(() => setLoading(false));
  }, [backend.messages]);

  if (loading) {
    return (
      <div className={"my-10"}>
        <LoadingSpinner />
      </div>
    );
  }

  if (rooms.length === 0) {
    return <div className={"my-10 text-center"}>No conversations yet.</div>;
  }

  return (
    <div className="flex flex-col">
      <div className="flex-1 overflow-y-auto">
        {rooms.map((room) => {
          const userParticipants = room.users?.filter((user) => user.user.id !== session.user?.id);
          const otherUser = userParticipants?.[0]?.user;
          const otherOrganization = room.organizations?.[0]?.organization;

          const displayName = otherUser
            ? [otherUser.firstName, otherUser.lastName].filter(Boolean).join(" ") || "Unknown User"
            : otherOrganization?.name || "Unknown Organization";

          // Get latest message from either sender
          const latestMessage = room.messages?.[0]; // Backend already sorts by createdAt desc
          const messagePreview = latestMessage?.content
            ? latestMessage.content.length > 50
              ? `${latestMessage.content.substring(0, 50)}…`
              : latestMessage.content
            : latestMessage?.attachments?.length
              ? `📎 ${latestMessage.attachments.length} attachment${latestMessage.attachments.length > 1 ? "s" : ""}`
              : "No messages yet";

          return (
            <Link
              key={`user-room-${room.id}`}
              href={`/messages/${room.id}`}
              className={cn("flex items-center gap-3 border-b p-4 hover:bg-muted/50", room.id === id && "bg-muted")}
            >
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary/10">{displayName.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{displayName}</div>
                <div className="truncate text-sm text-muted-foreground">{messagePreview}</div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
