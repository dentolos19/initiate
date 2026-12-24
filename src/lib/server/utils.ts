import type { Context } from "hono";

import { database } from "#/lib/database/database.server";
import { getAuth } from "#/lib/server/auth";

const MAX_PAGE_SIZE = 100;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(Math.trunc(value) || minimum, minimum), maximum);
}

/** Reads `page` and `limit` within bounds, so a caller can never ask for a whole table at once. */
export function getPagination(context: Context) {
  return {
    page: clamp(Number(context.req.query("page") ?? 1), 1, 1000),
    limit: clamp(Number(context.req.query("limit") ?? 10), 1, MAX_PAGE_SIZE),
  };
}

/** Identifies a caller for rate limits: signed-in users by account, and guests by IP. */
export function getCallerKey(context: Context) {
  return getAuth(context).userId ?? context.req.header("cf-connecting-ip") ?? "unknown";
}

export async function getUser(context: Context) {
  const { userId } = getAuth(context);
  if (!userId) return null;
  return database.query.user.findFirst({ where: { id: userId } });
}

export async function getOrganization(context: Context) {
  const { orgId } = getAuth(context);
  if (!orgId) return null;
  return database.query.organization.findFirst({ where: { id: orgId } });
}
