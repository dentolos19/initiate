import { generateText } from "ai";
import { Hono } from "hono";
import z from "zod";

import { publicOrganization, publicUser } from "#/lib/database/query-fragments.js";
import { messageRoom, roomOrganizationParticipant, roomUserParticipant } from "#/lib/database/schema.js";
import { logError } from "#/lib/http.server.js";
import { generationOptions } from "#/lib/server/integrations/ai.js";
import { getAuth } from "#/lib/server/integrations/auth.js";
import { database } from "#/lib/server/integrations/database.js";
import { canAccessRoom, isSameOrigin } from "#/lib/server/lib/room-access.js";
import { checkMembership, getOrganizationId } from "#/lib/server/lib/utils.js";
import { createLimitMiddleware } from "#/lib/server/middlewares.js";

const messages = new Hono<{ Bindings: Env }>();

const roomRelations = {
  organizations: { with: { organization: publicOrganization } },
  users: { with: { user: publicUser } },
} as const;

/** Puts the conversation with the newest message first, and those without messages last. */
function sortRooms<T extends { messages: { createdAt: Date }[] }>(rooms: T[]) {
  const getTime = (room: T) => room.messages[0]?.createdAt.getTime() ?? 0;
  return rooms.toSorted((left, right) => getTime(right) - getTime(left));
}

async function createMessageRoom(userIds: string[], organizationId?: string) {
  const roomId = crypto.randomUUID();
  const createRoom = database.insert(messageRoom).values({ id: roomId });
  const addUsers = database.insert(roomUserParticipant).values(userIds.map((userId) => ({ roomId, userId })));
  if (organizationId) {
    await database.batch([
      createRoom,
      addUsers,
      database.insert(roomOrganizationParticipant).values({ organizationId, roomId }),
    ]);
  } else {
    await database.batch([createRoom, addUsers]);
  }

  return database.query.messageRoom.findFirst({ where: { id: roomId }, with: roomRelations });
}

// Create a new chat room
messages.post("/rooms", async (c) => {
  const auth = getAuth(c);

  if (!auth?.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const body = await c.req.json();

  const { success, data } = z
    .object({
      userId: z.string().max(100).optional(),
      organizationId: z.string().max(100).optional(),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  if (!data.userId && !data.organizationId) {
    return c.json({ message: "At least one of user's or organization's ID must be provided." }, 400);
  }
  if (data.userId === "current") data.userId = auth.userId;
  if (data.organizationId === "current") {
    const organizationId = getOrganizationId(c);
    if (!organizationId) return c.json({ message: "Organization not found." }, 404);
    data.organizationId = organizationId;
  }
  if (
    data.userId &&
    data.organizationId &&
    data.userId !== auth.userId &&
    !(await checkMembership(auth.userId, data.organizationId))
  ) {
    return c.json({ message: "You are not a participant in this room." }, 403);
  }
  if (data.userId === auth.userId && !data.organizationId) {
    return c.json({ message: "Cannot create a conversation with yourself." }, 400);
  }

  const [targetUser, targetOrganization] = await Promise.all([
    data.userId ? database.query.user.findFirst({ where: { id: data.userId }, columns: { id: true } }) : true,
    data.organizationId
      ? database.query.organization.findFirst({ where: { id: data.organizationId }, columns: { id: true } })
      : true,
  ]);
  if (!targetUser) return c.json({ message: "User not found." }, 404);
  if (!targetOrganization) return c.json({ message: "Organization not found." }, 404);

  let room;

  if (data.userId && data.organizationId) {
    // Check for existing user-to-organization room
    room = await database.query.messageRoom.findFirst({
      where: {
        AND: [
          {
            users: { userId: data.userId },
          },
          {
            organizations: { organizationId: data.organizationId },
          },
        ],
      },
      with: roomRelations,
    });

    if (!room) {
      // Create new user-to-organization room
      room = await createMessageRoom([data.userId], data.organizationId);
    }
  } else if (data.userId) {
    // Check for existing user-to-user room
    room = await database.query.messageRoom.findFirst({
      where: {
        AND: [
          {
            users: { userId: auth.userId },
          },
          {
            users: { userId: data.userId },
          },
          {
            organizations: false,
          },
        ],
      },
      with: roomRelations,
    });

    if (!room) {
      // Create new user-to-user room
      room = await createMessageRoom([auth.userId, data.userId]);
    }
  } else if (data.organizationId) {
    // Check for existing user-to-organization room
    room = await database.query.messageRoom.findFirst({
      where: {
        AND: [
          {
            users: { userId: auth.userId },
          },
          {
            organizations: { organizationId: data.organizationId },
          },
        ],
      },
      with: roomRelations,
    });

    if (!room) {
      // Create new user-to-organization room
      room = await createMessageRoom([auth.userId], data.organizationId);
    }
  }

  return c.json(room);
});

// Get all chat rooms
messages.get("/rooms", async (c) => {
  const auth = getAuth(c);

  if (!auth?.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const context = c.req.query("context");

  if (context === "organization") {
    const organizationId = getOrganizationId(c);

    if (!organizationId) {
      return c.json({ message: "Organization not found." }, 404);
    }

    const authorized = await checkMembership(auth.userId, organizationId);

    if (!authorized) {
      return c.json({ message: "You are not a member of this organization." }, 403);
    }

    const rooms = await database.query.messageRoom.findMany({
      where: {
        organizations: { organizationId },
      },
      with: {
        ...roomRelations,
        messages: {
          orderBy: {
            createdAt: "desc",
          },
          limit: 1,
          with: {
            user: publicUser,
          },
        },
      },
    });

    return c.json(sortRooms(rooms));
  } else {
    const rooms = await database.query.messageRoom.findMany({
      where: {
        users: { userId: auth.userId },
      },
      with: {
        ...roomRelations,
        messages: {
          orderBy: {
            createdAt: "desc",
          },
          limit: 1,
          with: {
            user: publicUser,
          },
        },
      },
    });

    return c.json(sortRooms(rooms));
  }
});

// Get a specific chat room
messages.get("/rooms/:roomId", async (c) => {
  const auth = getAuth(c);

  if (!auth?.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const roomId = c.req.param("roomId");

  const room = await database.query.messageRoom.findFirst({
    where: {
      id: roomId,
    },
    with: {
      ...roomRelations,
      messages: {
        orderBy: {
          createdAt: "desc",
        },
        limit: 500,
        with: {
          user: publicUser,
        },
      },
    },
  });

  if (!room) {
    return c.json({ message: "Room not found." }, 404);
  }

  if (!(await canAccessRoom(room, auth.userId, checkMembership))) {
    return c.json({ message: "You are not a participant in this room." }, 403);
  }

  return c.json({ ...room, messages: room.messages.toReversed() });
});

// Enable communication via Durable Objects
messages.get("/rooms/:roomId/connect", async (c) => {
  const auth = getAuth(c);
  if (!auth.userId) return c.json({ message: "Unauthorized." }, 401);

  const origin = c.req.header("Origin");
  if (!isSameOrigin(origin, c.req.url)) {
    return c.json({ message: "Invalid origin." }, 403);
  }

  const roomId = c.req.param("roomId");

  const room = await database.query.messageRoom.findFirst({
    where: {
      id: roomId,
    },
    columns: {
      id: true,
    },
    with: {
      users: { columns: { userId: true } },
      organizations: { columns: { organizationId: true } },
    },
  });

  if (!room) {
    return c.json({ message: "Room not found." }, 404);
  }
  if (!(await canAccessRoom(room, auth.userId, checkMembership))) {
    return c.json({ message: "You are not a participant in this room." }, 403);
  }

  const id = c.env.MESSENGER.idFromName(room.id);
  const stub = c.env.MESSENGER.get(id);
  const request = new Request(c.req.raw);
  request.headers.set("X-Initiate-User-Id", auth.userId);
  request.headers.set("X-Initiate-Room-Id", room.id);
  return stub.fetch(request);
});

// AI chat summary route
messages.post("/rooms/:roomId/summary", createLimitMiddleware("AI_LIMIT"), async (c) => {
  const auth = getAuth(c);

  if (!auth?.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const roomId = c.req.param("roomId");

  const room = await database.query.messageRoom.findFirst({
    where: {
      id: roomId,
    },
    with: {
      ...roomRelations,
      messages: {
        orderBy: {
          createdAt: "desc",
        },
        limit: 50,
        with: {
          user: publicUser,
        },
      },
    },
  });

  if (!room) {
    return c.json({ message: "Room not found." }, 404);
  }

  if (!(await canAccessRoom(room, auth.userId, checkMembership))) {
    return c.json({ message: "You are not a participant in this room." }, 403);
  }

  // Generate the conversation summary through OpenRouter.
  try {
    const messageContents = room.messages
      .toReversed()
      .map((msg) => `${msg.user?.firstName ?? "Unknown"} ${msg.user?.lastName ?? ""}: ${msg.content}`)
      .join("\n");

    if (!messageContents.trim()) {
      return c.json({ message: "No messages found to summarize." }, 400);
    }

    const { text } = await generateText({
      ...generationOptions(),
      prompt: `Please provide a concise summary of the following chat conversation. Focus on the main topics discussed, key decisions made, and important points raised:

${messageContents}

Please format the summary in a clear and organized manner.`,
    });

    return c.json({ summary: text }, 200);
  } catch (error) {
    logError("room_summary_failed", error, { roomId });
    return c.json({ message: "Failed to generate summary." }, 500);
  }
});

export default messages;
