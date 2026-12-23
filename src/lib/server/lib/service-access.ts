import type { Context } from "hono";

import { getAuth } from "#/lib/server/integrations/auth.js";
import { database } from "#/lib/server/integrations/database.js";
import { checkMembership } from "#/lib/server/lib/utils.js";

/** Loads a service and whether the caller belongs to the organization that owns it. */
export async function getServiceAccess(context: Context, id: string) {
  const { userId } = getAuth(context);
  const service = await database.query.service.findFirst({ where: { id } });
  const isMember = Boolean(userId && service && (await checkMembership(userId, service.organizationId)));
  return { service, isMember };
}

/** Loads a service the caller may see. A draft is visible only to members of its organization. */
export async function findVisibleService(context: Context, id: string) {
  const { service, isMember } = await getServiceAccess(context, id);
  return service?.status === "draft" && !isMember ? undefined : service;
}
