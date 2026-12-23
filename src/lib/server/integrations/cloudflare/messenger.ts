import { DurableObject } from "cloudflare:workers";
import z from "zod";

import { publicUser } from "#/lib/database/query-fragments.js";
import { message as messageTable } from "#/lib/database/schema.js";
import { HttpError, logError } from "#/lib/http.server.js";
import { createDatabase } from "#/lib/server/integrations/database.js";
import { ownedMessage } from "#/lib/server/lib/owned-message.js";
import { canAccessRoom } from "#/lib/server/lib/room-access.js";
import { attachmentSchema } from "#/lib/server/lib/schema.js";
import type { AppDatabase } from "#/lib/server/types.js";

const messageSchema = z.object({
  id: z.string().optional(),
  action: z.enum(["send", "edit", "delete"]).default("send"),
  content: z.string().max(10_000).optional(),
  attachments: attachmentSchema.array().max(10).default([]),
});

function parseMessage(message: string | ArrayBuffer): unknown {
  if (typeof message !== "string") return;
  try {
    return JSON.parse(message);
  } catch {
    return;
  }
}

const socketIdentitySchema = z.object({ userId: z.string().min(1), roomId: z.string().min(1) });

export class Messenger extends DurableObject<Env> {
  database: AppDatabase;

  constructor(state: DurableObjectState, environment: Env) {
    super(state, environment);
    this.database = createDatabase(environment.DATABASE);

    this.ctx.blockConcurrencyWhile(async () => {
      for (const socket of this.ctx.getWebSockets()) {
        if (!socketIdentitySchema.safeParse(socket.deserializeAttachment()).success) {
          socket.close(1008, "Reconnect to authenticate.");
        }
      }
    });
  }

  async fetch(request: Request): Promise<Response> {
    const upgradeHeader = request.headers.get("Upgrade");
    if (upgradeHeader !== "websocket") return new Response("Expected Upgrade: websocket", { status: 426 });

    const identity = socketIdentitySchema.safeParse({
      userId: request.headers.get("X-Initiate-User-Id"),
      roomId: request.headers.get("X-Initiate-Room-Id"),
    });
    if (!identity.success) return new Response("Unauthorized.", { status: 401 });

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    server.serializeAttachment(identity.data);
    this.ctx.acceptWebSocket(server);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer) {
    try {
      const { success, data } = messageSchema.safeParse(parseMessage(message));
      if (!success) throw new HttpError(400, "Invalid message format.");
      const identity = socketIdentitySchema.safeParse(socket.deserializeAttachment());
      if (!identity.success) {
        socket.close(1008, "Reconnect to authenticate.");
        return;
      }

      const room = await this.database.query.messageRoom.findFirst({
        where: {
          id: identity.data.roomId,
        },
        with: {
          users: { columns: { userId: true } },
          organizations: { columns: { organizationId: true } },
        },
      });

      if (!room) {
        throw new HttpError(404, "Room not found.");
      }
      const isMember = async (userId: string, organizationId: string) =>
        Boolean(
          await this.database.query.authMember.findFirst({ where: { userId, organizationId }, columns: { id: true } }),
        );
      if (!(await canAccessRoom(room, identity.data.userId, isMember))) {
        socket.close(1008, "Room access revoked.");
        return;
      }

      let messageData: unknown;

      if (data.action !== "delete" && !data.content?.trim() && !data.attachments.length) {
        throw new HttpError(400, "A message needs text or an attachment.");
      }

      if (data.action === "send" && !data.id) {
        const [createdMessage] = await this.database
          .insert(messageTable)
          .values({
            roomId: room.id,
            userId: identity.data.userId,
            content: data.content ?? "",
            attachments: data.attachments,
          })
          .returning({ id: messageTable.id });
        messageData = await this.database.query.message.findFirst({
          where: { id: createdMessage.id },
          with: { user: publicUser },
        });
      } else if (data.action === "edit" && data.id) {
        const [updatedMessage] = await this.database
          .update(messageTable)
          .set({ content: data.content, updatedAt: new Date() })
          .where(ownedMessage(data.id, room.id, identity.data.userId))
          .returning({ id: messageTable.id });
        if (!updatedMessage) throw new HttpError(404, "Message not found.");
        messageData = await this.database.query.message.findFirst({
          where: { id: updatedMessage.id },
          with: { user: publicUser },
        });
      } else if (data.action === "delete" && data.id) {
        const [deletedMessage] = await this.database
          .delete(messageTable)
          .where(ownedMessage(data.id, room.id, identity.data.userId))
          .returning({ id: messageTable.id });
        if (!deletedMessage) throw new HttpError(404, "Message not found.");
      } else {
        throw new HttpError(400, "Invalid message format.");
      }

      const messageRaw = JSON.stringify({
        id: data.id,
        action: data.action,
        content: data.content,
        data: messageData,
      });

      // Broadcast message to all connected clients
      for (const connectedSocket of this.ctx.getWebSockets()) {
        const connectedIdentity = socketIdentitySchema.safeParse(connectedSocket.deserializeAttachment());
        if (
          !connectedIdentity.success ||
          connectedIdentity.data.roomId !== room.id ||
          !(await canAccessRoom(room, connectedIdentity.data.userId, isMember))
        ) {
          connectedSocket.close(1008, "Reconnect to authenticate.");
          continue;
        }
        connectedSocket.send(messageRaw);
      }
    } catch (error) {
      if (!(error instanceof HttpError)) logError("message_failed", error);
      const reason = error instanceof HttpError ? error.message : "Your message could not be processed. Try again.";
      socket.send(JSON.stringify({ error: reason }));
    }
  }

  async webSocketError(socket: WebSocket, error: unknown) {
    logError("socket_failed", error);
    socket.close(1011, "Internal Server Error");
  }

  async webSocketClose(socket: WebSocket, code: number) {
    // 1005 and 1006 only report how the peer closed, and sending them back throws.
    socket.close(code === 1005 || code === 1006 ? 1000 : code);
  }
}
