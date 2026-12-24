import { type AppDatabase, database } from "#/lib/database/database.server";

/** Whether a user belongs to an organization. Code outside an API request passes its own connection. */
export async function checkMembership(userId: string, organizationId: string, connection: AppDatabase = database) {
  const membership = await connection.query.authMember.findFirst({
    where: { userId, organizationId },
    columns: { id: true },
  });
  return Boolean(membership);
}

export async function resolveOrganizationAccess(
  userId: string | null,
  requestedId: string | undefined,
  activeId: string | null,
  isMember: (userId: string, organizationId: string) => Promise<boolean>,
) {
  const organizationId = requestedId ?? activeId;
  if (!organizationId) return { organizationId: null, denied: false };
  if (userId && (await isMember(userId, organizationId))) return { organizationId, denied: false };
  return { organizationId: null, denied: requestedId !== undefined };
}
