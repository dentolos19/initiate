import { type AppDatabase, createDatabase } from "#/lib/database/database.server.js";
import { canAccessRoom } from "#/lib/server/lib/room-access.js";

/** The room a file was shared in, or nothing for a public file such as a logo. */
export function getAssetRoom(object: Pick<R2Object, "customMetadata">) {
  return object.customMetadata?.room || undefined;
}

export async function canUseRoom(database: AppDatabase, roomId: string, userId: string) {
  const room = await database.query.messageRoom.findFirst({
    where: { id: roomId },
    columns: { id: true },
    with: {
      organizations: { columns: { organizationId: true } },
      users: { columns: { userId: true } },
    },
  });
  if (!room) return false;

  return canAccessRoom(room, userId, async (userId, organizationId) =>
    Boolean(await database.query.authMember.findFirst({ where: { organizationId, userId }, columns: { id: true } })),
  );
}

/** Whether a caller may read a file. A file shared in a conversation is only for its participants. */
export async function canReadAsset(
  connection: D1Database,
  object: Pick<R2Object, "customMetadata">,
  getUserId: () => Promise<string | undefined>,
) {
  const roomId = getAssetRoom(object);
  if (!roomId) return true;

  const userId = await getUserId();
  return Boolean(userId) && canUseRoom(createDatabase(connection), roomId, userId!);
}
