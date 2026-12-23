import type { MessageRoom } from "#/lib/backend/connectors/messages";

type Person = { firstName: string; lastName?: string | null };

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function getDaysAgo(date: Date, now: Date) {
  return Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
}

export function getFullName(person: Person) {
  return [person.firstName, person.lastName].filter(Boolean).join(" ") || "Unknown User";
}

/** Finds who a conversation is with. An organization's members all talk with the one buyer in the room. */
export function getRoomPeer(room: MessageRoom, context: "organization" | "personal", userId: string | undefined) {
  const users = room.users?.map((participant) => participant.user) ?? [];
  const user = context === "organization" ? users[0] : users.find((item) => item.id !== userId);
  if (user) return { id: user.id, imageUrl: user.imageUrl, name: getFullName(user) };

  const organization = room.organizations?.[0]?.organization;
  return {
    id: organization?.id,
    imageUrl: organization?.imageUrl,
    name: organization?.name ?? (context === "organization" ? "Unknown User" : "Unknown Organization"),
  };
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** Names a day in a conversation, such as "Today" or "December 20". */
export function formatDay(value: string, now = new Date()) {
  const date = new Date(value);
  const days = getDaysAgo(date, now);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

/** Fits the time of the latest activity in a list, such as "2:05 PM", "Mon", or "Dec 4". */
export function formatShortDate(value: string, now = new Date()) {
  const date = new Date(value);
  const days = getDaysAgo(date, now);
  if (days <= 0) return formatTime(value);
  if (days === 1) return "Yesterday";
  if (days < 7) return date.toLocaleDateString("en-US", { weekday: "short" });
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}
