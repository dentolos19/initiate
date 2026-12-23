import { afterAll, beforeAll, beforeEach, expect, mock, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Miniflare } from "miniflare";

mock.module("cloudflare:workers", () => ({
  DurableObject: class {
    constructor(
      readonly ctx: unknown,
      readonly env: unknown,
    ) {}
  },
}));
const { Messenger } = await import("#/lib/server/integrations/cloudflare/messenger");

const miniflare = new Miniflare({
  workers: [
    {
      config: {
        name: "messenger-test",
        compatibilityDate: "2026-10-01",
        manifest: {
          mainModule: "index.js",
          modules: { "index.js": { type: "esm", contents: "export default { fetch: () => new Response('ok') }" } },
        },
        env: { DATABASE: { type: "d1", id: "messenger-test" } },
      },
    },
  ],
});

class TestSocket {
  sent: { action?: string; content?: string; data?: unknown; error?: string }[] = [];
  closed?: number;
  constructor(readonly userId: string) {}
  deserializeAttachment() {
    return { userId: this.userId, roomId: "room" };
  }
  send(message: string) {
    this.sent.push(JSON.parse(message));
  }
  close(code: number) {
    this.closed = code;
  }
}

let messenger: InstanceType<typeof Messenger>;
const alice = new TestSocket("alice");
const bob = new TestSocket("bob");
const stranger = new TestSocket("stranger");

function send(socket: TestSocket, message: unknown) {
  const raw = typeof message === "string" ? message : JSON.stringify(message);
  return messenger.webSocketMessage(socket as unknown as WebSocket, raw);
}

beforeAll(async () => {
  const bindings = await miniflare.getBindings<Env>();
  const migrations = join(import.meta.dir, "../migrations");
  for (const name of readdirSync(migrations).sort()) {
    const sql = readFileSync(join(migrations, name, "migration.sql"), "utf8");
    for (const statement of sql.split("--> statement-breakpoint")) {
      if (statement.trim()) await bindings.DATABASE.prepare(statement).run();
    }
  }
  await bindings.DATABASE.batch(
    [
      `INSERT INTO users (id, firstName, email) VALUES
        ('alice', 'Alice', 'alice@secret.test'), ('bob', 'Bob', 'bob@secret.test'), ('stranger', 'Sam', 'sam@secret.test')`,
      "INSERT INTO communication_rooms (id) VALUES ('room')",
      "INSERT INTO user_participants (roomId, userId) VALUES ('room', 'alice'), ('room', 'bob')",
      "INSERT INTO communication_messages (id, userId, roomId, content) VALUES ('message', 'alice', 'room', 'Hello')",
    ].map((statement) => bindings.DATABASE.prepare(statement)),
  );
  const state = { blockConcurrencyWhile: async () => {}, getWebSockets: () => [alice, bob, stranger] };
  messenger = new Messenger(state as unknown as DurableObjectState, bindings);
});

beforeEach(() => {
  for (const socket of [alice, bob, stranger]) Object.assign(socket, { sent: [], closed: undefined });
});

afterAll(async () => miniflare.dispose());

test("sends a message only to people in the room, without private profile data", async () => {
  await send(alice, { action: "send", content: "Hi" });
  expect(bob.sent).toHaveLength(1);
  expect(bob.sent[0].data).toMatchObject({ content: "Hi", user: { id: "alice", firstName: "Alice" } });
  expect(JSON.stringify(bob.sent)).not.toContain("secret");
  expect(stranger).toMatchObject({ sent: [], closed: 1008 });
});

test("rejects senders outside the room and edits of someone else's message", async () => {
  await send(stranger, { action: "send", content: "Hi" });
  expect(stranger.closed).toBe(1008);
  expect(bob.sent).toEqual([]);

  await send(bob, { action: "edit", id: "message", content: "Hacked" });
  await send(bob, { action: "delete", id: "message" });
  expect(bob.sent).toEqual([{ error: "Message not found." }, { error: "Message not found." }]);
  expect(alice.sent).toEqual([]);
});

test("rejects malformed, empty, and oversized messages without internal details", async () => {
  await send(alice, "{");
  await send(alice, { action: "send", content: "  " });
  await send(alice, { action: "send", content: "a".repeat(10_001) });
  await send(alice, { action: "send", attachments: [{ id: "../api/admin", name: "a", type: "b" }] });
  expect(alice.sent.map((message) => message.error)).toEqual([
    "Invalid message format.",
    "A message needs text or an attachment.",
    "Invalid message format.",
    "Invalid message format.",
  ]);
  expect(bob.sent).toEqual([]);
});

test("closes with a code that a server may send", async () => {
  for (const [received, sent] of [
    [1005, 1000],
    [1006, 1000],
    [1001, 1001],
  ]) {
    await messenger.webSocketClose(alice as unknown as WebSocket, received);
    expect(alice.closed).toBe(sent);
  }
});
