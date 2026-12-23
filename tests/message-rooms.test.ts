import { expect, test } from "bun:test";

import type { MessageRoom } from "#/lib/backend/connectors/messages";
import { formatDay, formatShortDate, getRoomPeer } from "#/routes/_platform/messages/-components/rooms";

const buyer = { firstName: "Ada", id: "buyer", lastName: "Lim" };
const room = {
  id: "room",
  organizations: [{ organization: { id: "org", name: "Northlight" } }],
  users: [{ user: buyer }],
} as unknown as MessageRoom;

test("names the other side of a conversation", () => {
  expect(getRoomPeer(room, "personal", "buyer")).toMatchObject({ id: "org", name: "Northlight" });
  expect(getRoomPeer(room, "organization", "member")).toMatchObject({ id: "buyer", name: "Ada Lim" });
});

test("names days by the calendar, not by 24 hours", () => {
  const now = new Date(2026, 11, 23, 0, 30);
  const at = (...parts: [number, number, number, number]) => new Date(...parts).toISOString();
  expect(formatDay(at(2026, 11, 23, 0), now)).toBe("Today");
  expect(formatDay(at(2026, 11, 22, 23), now)).toBe("Yesterday");
  expect(formatDay(at(2026, 11, 4, 9), now)).toBe("December 4");
  expect(formatDay(at(2025, 11, 4, 9), now)).toBe("December 4, 2025");
  expect(formatShortDate(at(2026, 11, 21, 9), now)).toBe("Mon");
  expect(formatShortDate(at(2026, 11, 4, 9), now)).toBe("Dec 4");
});
