import { or, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { Context } from "hono";

import {
  communityPostCountExtras,
  organizationCountExtras,
  publicOrganization,
  publicUser,
  serviceCountExtras,
  userCountExtras,
} from "#/lib/database/query-fragments.js";
import { communityPost } from "#/lib/database/schema.js";
import { logError } from "#/lib/http.server.js";
import { withinLimit } from "#/lib/rate-limit.server.js";
import { getAuth } from "#/lib/server/integrations/auth.js";
import { database, insertEmbedding, searchEmbeddings } from "#/lib/server/integrations/database.js";

const MAX_PAGE_SIZE = 100;
const MAX_QUERY_LENGTH = 200;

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

// D1 rejects `LIKE` patterns over 50 bytes, and `LIKE` treats `%` and `_` in the query as wildcards.
function contains(columns: SQLiteColumn[], query: string) {
  return or(...columns.map((column) => sql`instr(lower(${column}), lower(${query})) > 0`));
}

/** Matches a category by its name or by the way it is stored: "Customer Service" also finds `customer-service`. */
function hasTag(tags: SQLiteColumn, query: string) {
  const slug = query.toLowerCase().replaceAll(/\s+/g, "-");
  return sql`exists (select 1 from json_each(${tags}) where lower(value) in (${query.toLowerCase()}, ${slug}))`;
}

export function forceSerializable<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export async function getUser(context: Context) {
  const auth = getAuth(context);
  if (!auth || !auth.userId) return null;
  return await database.query.user.findFirst({
    where: {
      id: auth.userId,
    },
  });
}

export async function getOrganization(context: Context) {
  const orgId = getOrganizationId(context);
  if (!orgId) return null;
  return await database.query.organization.findFirst({
    where: {
      id: orgId,
    },
  });
}

export function getOrganizationId(context: Context) {
  return getAuth(context).orgId;
}

export async function checkMembership(userId: string, organizationId: string) {
  const membership = await database.query.authMember.findFirst({ where: { userId, organizationId } });
  return Boolean(membership);
}

/** Finds records close in meaning to the query, or nothing when the caller is over the limit or the lookup fails. */
async function searchSemantically(context: Context, tableName: string, query: string) {
  if (!(await withinLimit(context.env?.SEARCH_LIMIT, getCallerKey(context)))) return [];
  try {
    const { generateEmbedding } = await import("#/lib/server/lib/embeddings.js");
    const embedding = await generateEmbedding(query);
    // D1 binds at most 100 values per query, so this leaves room for the other conditions.
    const similarities = await searchEmbeddings(tableName, embedding.vector, 1, 50);
    return similarities.filter((item) => item.similarity >= 0.55);
  } catch (error) {
    logError("semantic_search_failed", error, { tableName });
    return [];
  }
}

export async function searchServices(context: Context, rawQuery: string, page: number = 1, limit: number = 10) {
  const auth = getAuth(context);
  const query = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);
  const offset = (page - 1) * limit;
  const candidateLimit = Math.min(offset + limit, 100);
  const normalizedQuery = query.trim().toLowerCase();

  const textServices = await database.query.service.findMany({
    limit: candidateLimit,
    where: {
      status: "published",
      RAW: (service) =>
        or(contains([service.name, service.description, service.tagline], query), hasTag(service.tags, query))!,
    },
    extras: serviceCountExtras,
    with: {
      organization: { columns: { verified: true } },
      likes: auth?.userId ? { where: { userId: auth.userId } } : false,
      plans: { where: { default: true }, limit: 1 },
    },
  });

  const mapService = (service: (typeof textServices)[number], similarity = 1) => ({
    ...service,
    verified: service.organization?.verified ?? false,
    plan: service.plans[0] ?? null,
    orders: service.ordersCount,
    likes: service.likesCount,
    isLiked: (service.likes?.length ?? 0) > 0,
    similarity,
  });

  const textResults = textServices
    .toSorted((left, right) => {
      const leftExact = left.name.trim().toLowerCase() === normalizedQuery;
      const rightExact = right.name.trim().toLowerCase() === normalizedQuery;
      return Number(rightExact) - Number(leftExact);
    })
    .map((service) => mapService(service));

  const similarities = await searchSemantically(context, "service", query);
  if (!similarities.length) return textResults.slice(offset, offset + limit);

  const services = await database.query.service.findMany({
    where: { id: { in: similarities.map((item) => item.id) }, status: "published" },
    extras: serviceCountExtras,
    with: {
      organization: { columns: { verified: true } },
      likes: auth?.userId ? { where: { userId: auth.userId } } : false,
      plans: { where: { default: true }, limit: 1 },
    },
  });

  const textIds = new Set(textResults.map((service) => service.id));
  const semanticResults = similarities.flatMap((item) => {
    const service = services.find((service) => service.id === item.id);
    if (!service || textIds.has(service.id)) return [];
    return [mapService(service, item.similarity)];
  });

  return [...textResults, ...semanticResults].slice(offset, offset + limit);
}

export async function searchOrganizations(context: Context, rawQuery: string, page: number = 1, limit: number = 10) {
  const auth = getAuth(context);
  const query = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);

  const organizations = await database.query.organization.findMany({
    ...publicOrganization,
    where: {
      RAW: (organization) => contains([organization.name, organization.description], query)!,
    },
    limit,
    offset: (page - 1) * limit,
    orderBy: { createdAt: "desc" },
    extras: organizationCountExtras,
    with: {
      likes: auth?.userId ? { where: { userId: auth.userId } } : false,
    },
  });

  return organizations.map((organization) => ({
    ...organization,
    likes: organization.likesCount,
    isLiked: (organization.likes?.length ?? 0) > 0,
  }));
}

export async function searchUsers(context: Context, rawQuery: string, page: number = 1, limit: number = 10) {
  const auth = getAuth(context);
  const query = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);
  const offset = (page - 1) * limit;
  const candidateLimit = Math.min(offset + limit, 100);
  const normalizedQuery = query.trim().toLowerCase();

  const textUsers = await database.query.user.findMany({
    ...publicUser,
    limit: candidateLimit,
    where: {
      RAW: (user) => contains([user.firstName, user.lastName, user.description, user.tagline], query)!,
    },
    extras: userCountExtras,
    with: {
      followers: auth?.userId ? { where: { userId: auth.userId } } : false,
    },
  });

  const mapUser = (user: (typeof textUsers)[number], similarity = 1) => ({
    ...user,
    followers: user.followersCount,
    following: user.followingsCount,
    isFollowing: (user.followers?.length ?? 0) > 0,
    similarity,
  });

  const textResults = textUsers
    .toSorted((left, right) => {
      const leftName = `${left.firstName} ${left.lastName ?? ""}`.trim().toLowerCase();
      const rightName = `${right.firstName} ${right.lastName ?? ""}`.trim().toLowerCase();
      return Number(rightName === normalizedQuery) - Number(leftName === normalizedQuery);
    })
    .map((user) => mapUser(user));

  const similarities = await searchSemantically(context, "user", query);
  if (!similarities.length) return textResults.slice(offset, offset + limit);

  const users = await database.query.user.findMany({
    ...publicUser,
    where: { id: { in: similarities.map((item) => item.id) } },
    extras: userCountExtras,
    with: {
      followers: auth?.userId ? { where: { userId: auth.userId } } : false,
    },
  });

  const textIds = new Set(textResults.map((user) => user.id));
  const semanticResults = similarities.flatMap((item) => {
    const user = users.find((user) => user.id === item.id);
    if (!user || textIds.has(user.id)) return [];
    return [mapUser(user, item.similarity)];
  });

  return [...textResults, ...semanticResults].slice(offset, offset + limit);
}

export async function searchGrants(rawQuery: string, page: number = 1, limit: number = 10) {
  const query = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);

  return database.query.resourceGrant.findMany({
    where: {
      RAW: (grant) => contains([grant.name, grant.description, grant.provider], query)!,
    },
    orderBy: { createdAt: "desc" },
    limit,
    offset: (page - 1) * limit,
  });
}

export async function createCommunityPost(
  context: Context,
  data: {
    type: string;
    title: string;
    content: string;
    htmlContent?: string;
    tags?: string[];
    budget?: number;
    deadline?: string;
    confirmPost: boolean;
  },
) {
  const auth = getAuth(context);

  if (!auth?.userId) {
    return {
      success: false,
      message: "You must be logged in to create a post.",
      requiresAuth: true,
    };
  }

  const { type, title, content, htmlContent, tags, budget, deadline, confirmPost } = data;

  if (!confirmPost) {
    return {
      success: true,
      preview: true,
      postData: {
        type,
        title,
        content,
        tags: tags || [],
        budget,
        deadline,
      },
      message: "Post prepared. Please confirm if you want to publish this post to the community.",
    };
  }

  try {
    // Create the post in the database - use HTML content if provided, otherwise use plain content
    const [createdPost] = await database
      .insert(communityPost)
      .values({
        userId: auth.userId,
        title,
        content: htmlContent || content,
        type,
        tags: tags || [],
        budget,
        deadline: deadline ? new Date(deadline) : null,
      })
      .returning({ id: communityPost.id });
    const post = await database.query.communityPost.findFirst({
      where: { id: createdPost.id },
      extras: communityPostCountExtras,
      with: {
        user: publicUser,
        organization: publicOrganization,
      },
    });

    if (!post) throw new Error("Community post was not found after creation.");

    const { indexEmbeddings } = await import("#/lib/server/lib/embeddings.js");
    await indexEmbeddings(
      (vector) => insertEmbedding("communityPost", post.id, vector),
      post.title,
      post.content,
      (post.tags || []).join(", "),
    );

    return {
      success: true,
      message: "Post created successfully!",
      redirectUrl: `/community/${post.id}`,
      post: {
        ...post,
        comments: post.commentsCount,
        likes: post.likesCount,
        liked: false,
      },
    };
  } catch (error) {
    logError("post_creation_failed", error, { userId: auth.userId });
    return {
      success: false,
      message: "Failed to create post. Please try again.",
    };
  }
}
