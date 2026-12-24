import { or, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { Context } from "hono";

import { database, searchEmbeddings } from "#/lib/database/database.server";
import {
  organizationDetails,
  publicUser,
  serviceDetails,
  toOrganization,
  toService,
  toUser,
  userDetails,
} from "#/lib/database/query-fragments";
import { logError } from "#/lib/http.server";
import { withinLimit } from "#/lib/rate-limit.server";
import { getAuth } from "#/lib/server/auth";
import { generateEmbedding } from "#/lib/server/integrations/embeddings";
import { getCallerKey } from "#/lib/server/utils";
import { getFullName } from "#/lib/utils";

const MAX_QUERY_LENGTH = 200;
const MAX_CANDIDATES = 100;

function trimQuery(query: string) {
  return query.trim().slice(0, MAX_QUERY_LENGTH);
}

// D1 rejects `LIKE` patterns over 50 bytes, and `LIKE` treats `%` and `_` in the query as wildcards.
function contains(columns: SQLiteColumn[], query: string) {
  return or(...columns.map((column) => sql`instr(lower(${column}), lower(${query})) > 0`))!;
}

/** Matches a category by its name or by the way it is stored: "Customer Service" also finds `customer-service`. */
function hasTag(tags: SQLiteColumn, query: string) {
  const slug = query.toLowerCase().replaceAll(/\s+/g, "-");
  return sql`exists (select 1 from json_each(${tags}) where lower(value) in (${query.toLowerCase()}, ${slug}))`;
}

/** Finds records close in meaning to the query, or nothing when the caller is over the limit or the lookup fails. */
async function findSimilar(context: Context, tableName: string, query: string) {
  if (!(await withinLimit(context.env?.SEARCH_LIMIT, getCallerKey(context)))) return [];
  try {
    // D1 binds at most 100 values per query, so this leaves room for the other conditions.
    const similarities = await searchEmbeddings(tableName, await generateEmbedding(query), 1, 50);
    return similarities.filter((item) => item.similarity >= 0.55);
  } catch (error) {
    logError("semantic_search_failed", error, { tableName });
    return [];
  }
}

/** Orders results by exact name, then by other text matches, then by closeness in meaning. */
async function search<T extends { id: string }>(
  context: Context,
  tableName: string,
  query: string,
  page: number,
  limit: number,
  source: {
    findByText: (limit: number) => Promise<T[]>;
    findByIds: (ids: string[]) => Promise<T[]>;
    getName: (record: T) => string;
  },
) {
  const start = (page - 1) * limit;
  const isExact = (record: T) => Number(source.getName(record).trim().toLowerCase() === query.toLowerCase());
  const matches = await source.findByText(Math.min(start + limit, MAX_CANDIDATES));
  const results = matches
    .toSorted((left, right) => isExact(right) - isExact(left))
    .map((record) => ({ ...record, similarity: 1 }));

  const found = new Set(matches.map((record) => record.id));
  const similarities = (await findSimilar(context, tableName, query)).filter((item) => !found.has(item.id));
  if (similarities.length) {
    const records = new Map(
      (await source.findByIds(similarities.map((item) => item.id))).map((record) => [record.id, record]),
    );
    for (const { id, similarity } of similarities) {
      const record = records.get(id);
      if (record) results.push({ ...record, similarity });
    }
  }

  return results.slice(start, start + limit);
}

export async function searchServices(context: Context, rawQuery: string, page: number, limit: number) {
  const query = trimQuery(rawQuery);
  const details = serviceDetails(getAuth(context).userId);
  const results = await search(context, "service", query, page, limit, {
    findByText: (limit) =>
      database.query.service.findMany({
        ...details,
        limit,
        where: {
          status: "published",
          RAW: (service) =>
            or(contains([service.name, service.description, service.tagline], query), hasTag(service.tags, query))!,
        },
      }),
    findByIds: (ids) =>
      database.query.service.findMany({ ...details, where: { id: { in: ids }, status: "published" } }),
    getName: (service) => service.name,
  });
  return results.map((service) => toService(service));
}

export async function searchUsers(context: Context, rawQuery: string, page: number, limit: number) {
  const query = trimQuery(rawQuery);
  const details = { ...publicUser, ...userDetails(getAuth(context).userId) };
  const results = await search(context, "user", query, page, limit, {
    findByText: (limit) =>
      database.query.user.findMany({
        ...details,
        limit,
        where: { RAW: (user) => contains([user.firstName, user.lastName, user.description, user.tagline], query) },
      }),
    findByIds: (ids) => database.query.user.findMany({ ...details, where: { id: { in: ids } } }),
    getName: (user) => getFullName(user),
  });
  return results.map((user) => toUser(user));
}

export async function searchOrganizations(context: Context, rawQuery: string, page: number, limit: number) {
  const query = trimQuery(rawQuery);
  const organizations = await database.query.organization.findMany({
    ...organizationDetails(getAuth(context).userId),
    where: { RAW: (organization) => contains([organization.name, organization.description], query) },
    limit,
    offset: (page - 1) * limit,
    orderBy: { createdAt: "desc" },
  });
  return organizations.map((organization) => toOrganization(organization));
}

export async function searchGrants(rawQuery: string, page: number, limit: number) {
  const query = trimQuery(rawQuery);
  return database.query.resourceGrant.findMany({
    where: { RAW: (grant) => contains([grant.name, grant.description, grant.provider], query) },
    orderBy: { createdAt: "desc" },
    limit,
    offset: (page - 1) * limit,
  });
}
