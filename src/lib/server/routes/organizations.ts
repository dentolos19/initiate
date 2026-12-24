import { and, desc, eq, sql } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { z } from "zod";

import { database, insertEmbedding } from "#/lib/database/database.server";
import {
  organizationCountExtras,
  organizationDetails,
  publicOrganization,
  publicUser,
  serviceDetails,
  toOrganization,
  toService,
} from "#/lib/database/query-fragments";
import { order, organization as organizationTable, organizationLike } from "#/lib/database/schema";
import { HttpError } from "#/lib/http.server";
import { checkMembership } from "#/lib/server/access/organizations";
import { getAuth } from "#/lib/server/auth";
import { indexEmbeddings } from "#/lib/server/integrations/embeddings";
import { createLimitMiddleware } from "#/lib/server/middlewares";
import { searchOrganizations } from "#/lib/server/search";
import { getPagination } from "#/lib/server/utils";

const organizations = new Hono();

/** Resolves `current` to the organization the caller works in. */
function resolveOrganizationId(c: Context, id: string) {
  return (id === "current" && getAuth(c).orgId) || id;
}

/** Answers the organization's ID, and rejects anyone who is not its member. */
async function getMemberOrganizationId(c: Context, id: string) {
  const { userId } = getAuth(c);
  if (!userId) throw new HttpError(401, "Please login.");
  const organizationId = resolveOrganizationId(c, id);
  if (await checkMembership(userId, organizationId)) return organizationId;
  throw new HttpError(403, "You are not a member of this organization.");
}

// Search organizations
organizations.get("/search", async (c) => {
  const query = c.req.query("query");
  const { page, limit } = getPagination(c);

  if (!query) {
    return c.json({ message: "Search query is required." }, 400);
  }

  const result = await searchOrganizations(c, query, page, limit);
  return c.json(result);
});

// Query organizations
organizations.get("/", async (c) => {
  const auth = getAuth(c);
  const query = c.req.query("query");
  const { page, limit } = getPagination(c);

  if (query) return c.json(await searchOrganizations(c, query, page, limit));

  const organizations = await database.query.organization.findMany({
    offset: (page - 1) * limit,
    limit,
    ...organizationDetails(auth.userId),
  });

  return c.json(organizations.map(toOrganization));
});

// Get popular organizations
organizations.get("/popular", async (c) => {
  const auth = getAuth(c);
  const { page, limit } = getPagination(c);

  const organizations = (
    await database.query.organization.findMany({
      offset: (page - 1) * limit,
      limit,
      orderBy: (organization) =>
        desc(
          sql`(select count(*) from ${organizationLike} where ${organizationLike.organizationId} = ${organization.id})`,
        ),
      ...organizationDetails(auth.userId),
    })
  ).map(toOrganization);

  return c.json(organizations);
});

// Update organization
organizations.put("/:id", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  const auth = getAuth(c);

  const id = await getMemberOrganizationId(c, c.req.param("id"));

  const body = await c.req.json();

  const { success, data } = z
    .object({
      bannerUrl: z.string().max(2000).optional(),
      imageUrl: z.string().max(2000).optional(),
      name: z.string().trim().min(1).max(100).optional(),
      location: z.string().max(200).optional(),
      tagline: z.string().max(500).optional(),
      description: z.string().max(100_000).optional(),
      type: z.enum(["startup", "business"]).optional(),
      tags: z.string().max(100).array().max(50).optional(),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  await database.update(organizationTable).set(data).where(eq(organizationTable.id, id));
  const organization = await database.query.organization.findFirst({
    where: { id },
    ...organizationDetails(auth.userId),
  });

  await indexEmbeddings(
    (vector) => insertEmbedding("organization", organization!.id, vector),
    organization!.name,
    organization!.description,
  );

  return c.json(toOrganization(organization!));
});

// Get organization
organizations.get("/:id", async (c) => {
  const id = resolveOrganizationId(c, c.req.param("id"));

  const auth = getAuth(c);

  const organization = await database.query.organization.findFirst({
    where: {
      id,
    },
    ...organizationDetails(auth.userId),
  });

  if (!organization) return c.json({ message: "Organization not registered." }, 404);

  return c.json(toOrganization(organization));
});

// Get organization's services
organizations.get("/:id/services", async (c) => {
  const auth = getAuth(c);

  const id = resolveOrganizationId(c, c.req.param("id"));

  // Only members see their organization's drafts.
  const member = auth.userId ? await checkMembership(auth.userId, id) : false;

  const services = (
    await database.query.service.findMany({
      where: {
        organizationId: id,
        ...(member ? {} : { status: "published" }),
      },
      orderBy: { createdAt: "desc" },
      limit: 200,
      ...serviceDetails(auth.userId),
    })
  ).map(toService);

  return c.json(services);
});

// Get organization's orders
organizations.get("/:id/orders", async (c) => {
  const id = await getMemberOrganizationId(c, c.req.param("id"));

  const filter = z.enum(["pending", "confirmed", "completed"]).safeParse(c.req.query("filter")).data;

  const orders = await database.query.order.findMany({
    where: {
      organizationId: id,
      ...(filter ? { status: filter } : {}),
    },
    orderBy: {
      createdAt: "desc",
    },
    limit: 200,
    with: {
      service: true,
      user: publicUser,
      organization: publicOrganization,
    },
  });

  return c.json(orders);
});

// Get organization's order statistics
organizations.get("/:id/orders/statistics", async (c) => {
  const id = await getMemberOrganizationId(c, c.req.param("id"));

  const [totalOrders, pendingConfirmation, pendingCompletion, completedOrders] = await Promise.all([
    database.$count(order, eq(order.organizationId, id)),
    database.$count(order, and(eq(order.organizationId, id), eq(order.status, "pending"))),
    database.$count(order, and(eq(order.organizationId, id), eq(order.status, "confirmed"))),
    database.$count(order, and(eq(order.organizationId, id), eq(order.status, "completed"))),
  ]);

  return c.json({
    totalOrders,
    pendingConfirmation,
    pendingCompletion,
    completedOrders,
  });
});

// Like organization
organizations.post("/:id/like", async (c) => {
  const auth = getAuth(c);

  if (!auth.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const id = c.req.param("id");

  const organization = await database.query.organization.findFirst({
    ...publicOrganization,
    where: {
      id,
    },
    extras: organizationCountExtras,
  });

  if (!organization) {
    return c.json({ message: "Organization not found." }, 404);
  }

  const likeExists = await database.query.organizationLike.findFirst({
    where: { userId: auth.userId, organizationId: id },
  });

  if (likeExists) {
    return c.json({ message: "You have already liked this organization." }, 400);
  }

  await database.insert(organizationLike).values({ organizationId: id, userId: auth.userId });

  return c.json({
    ...organization,
    likes: organization.likesCount + 1,
    isLiked: true,
  });
});

// Unlike organization
organizations.post("/:id/unlike", async (c) => {
  const auth = getAuth(c);

  if (!auth.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const id = c.req.param("id");

  const organization = await database.query.organization.findFirst({
    ...publicOrganization,
    where: {
      id,
    },
    extras: organizationCountExtras,
  });

  if (!organization) {
    return c.json({ message: "Organization not found." }, 404);
  }

  const likeExists = await database.query.organizationLike.findFirst({
    where: { userId: auth.userId, organizationId: id },
  });

  if (!likeExists) {
    return c.json({ message: "You have not liked this organization." }, 400);
  }

  await database
    .delete(organizationLike)
    .where(and(eq(organizationLike.userId, auth.userId), eq(organizationLike.organizationId, id)));

  return c.json({
    ...organization,
    likes: organization.likesCount - 1,
    isLiked: false,
  });
});

export default organizations;
