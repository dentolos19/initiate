import { and, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { database, insertEmbedding, searchEmbeddings } from "#/lib/database/database.server";
import { publicUser, serviceDetails, toService } from "#/lib/database/query-fragments";
import { service as serviceTable, serviceLike } from "#/lib/database/schema";
import { HttpError, logError } from "#/lib/http.server";
import { withinLimit } from "#/lib/rate-limit.server";
import { findVisibleService, getServiceAccess } from "#/lib/server/access/services";
import { getAuth } from "#/lib/server/auth";
import { generateEmbedding, indexEmbeddings } from "#/lib/server/integrations/embeddings";
import { createLimitMiddleware } from "#/lib/server/middlewares";
import { createPaymentReference } from "#/lib/server/payments";
import { searchServices } from "#/lib/server/search";
import { getCallerKey, getOrganization, getPagination, getUser } from "#/lib/server/utils";

const services = new Hono<{ Bindings: Env }>();
const serviceSchema = z.object({
  imageUrl: z.string().max(2000).optional(),
  bannerUrl: z.string().max(2000).optional(),
  name: z.string().trim().min(1).max(200),
  type: z.enum(["api", "mcp", "saas", "other"]).default("other"),
  status: z.enum(["draft", "unlisted", "published"]).optional(),
  description: z.string().max(100_000).optional(),
  tagline: z.string().max(500).optional(),
  tags: z.string().max(100).array().max(50).default([]),
});
const serviceUpdateSchema = serviceSchema.extend({
  name: serviceSchema.shape.name.optional(),
  type: serviceSchema.shape.type.unwrap().optional(),
  tags: serviceSchema.shape.tags.unwrap().optional(),
});

/** Rejects a change to a service that another organization owns. */
async function requireOwnService(id: string, organizationId: string) {
  const service = await database.query.service.findFirst({ where: { id }, columns: { organizationId: true } });
  if (!service) throw new HttpError(404, "Service not found.");
  if (service.organizationId !== organizationId) {
    throw new HttpError(403, "Only members of the service's organization can change it.");
  }
}

/** Loads the published services behind search matches, in the order of the matches. */
async function getSimilarServices(userId: string | null, similarities: { id: string; similarity: number }[]) {
  const services = await database.query.service.findMany({
    ...serviceDetails(userId),
    where: { id: { in: similarities.map((item) => item.id) }, status: "published" },
  });
  return similarities.flatMap(({ id, similarity }) => {
    const service = services.find((service) => service.id === id);
    return service ? [{ ...toService(service), similarity }] : [];
  });
}

async function getPopularServices(userId: string | null | undefined, page: number, limit: number) {
  return (
    await database.query.service.findMany({
      offset: (page - 1) * limit,
      limit,
      orderBy: (service) =>
        desc(sql`(select count(*) from ${serviceLike} where ${serviceLike.serviceId} = ${service.id})`),
      where: {
        status: "published",
      },
      ...serviceDetails(userId),
    })
  ).map(toService);
}

// Search services
services.get("/search", async (c) => {
  const query = c.req.query("query");
  const { page, limit } = getPagination(c);

  if (!query) {
    return c.json({ message: "Search query is required." }, 400);
  }

  const result = await searchServices(c, query, page, limit);
  return c.json(result);
});

// Query services
services.get("/", async (c) => {
  const auth = getAuth(c);
  const query = c.req.query("query");
  const { page, limit } = getPagination(c);
  if (query) return c.json(await searchServices(c, query, page, limit));

  const services = await database.query.service.findMany({
    offset: (page - 1) * limit,
    limit,
    where: {
      status: "published",
    },
    ...serviceDetails(auth.userId),
  });

  return c.json(services.map(toService));
});

// Get latest services
services.get("/latest", async (c) => {
  const { userId } = getAuth(c);
  const { page, limit } = getPagination(c);

  const services = (
    await database.query.service.findMany({
      offset: (page - 1) * limit,
      limit,
      where: {
        status: "published",
      },
      orderBy: {
        createdAt: "desc",
      },
      ...serviceDetails(userId),
    })
  ).map(toService);

  return c.json(services);
});

// Get popular services
services.get("/popular", async (c) => {
  const { userId } = getAuth(c);
  const { page, limit } = getPagination(c);

  return c.json(await getPopularServices(userId, page, limit));
});

// Get relevant services
services.get("/relevant", async (c) => {
  const user = await getUser(c);
  const { page, limit } = getPagination(c);

  // Over the limit, popular services still answer the page without paying for an embedding.
  if (!user?.prompt || !(await withinLimit(c.env.SEARCH_LIMIT, getCallerKey(c)))) {
    return c.json(await getPopularServices(user?.id, page, limit));
  }

  let similarities: Awaited<ReturnType<typeof searchEmbeddings>>;
  try {
    similarities = await searchEmbeddings("service", await generateEmbedding(user.prompt), page, limit);
  } catch (error) {
    logError("relevant_services_failed", error, { userId: user.id });
    return c.json(await getPopularServices(user.id, page, limit));
  }

  return c.json(await getSimilarServices(user.id, similarities));
});

// Create service
services.post("/", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  const user = await getUser(c);
  const organization = await getOrganization(c);

  if (!user || !organization) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const body = await c.req.json();

  const { success, data } = serviceSchema.safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  const [service] = await database
    .insert(serviceTable)
    .values({
      ...data,
      organizationId: organization.id,
      productReference: createPaymentReference("product"),
    })
    .returning();

  await indexEmbeddings(
    (vector) => insertEmbedding("service", service.id, vector),
    service.name,
    service.tagline,
    service.description,
  );

  return c.json({
    ...service,
    verified: organization.verified,
  });
});

// Update service
services.put("/:id", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  const user = await getUser(c);
  const organization = await getOrganization(c);

  if (!user || !organization) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const id = c.req.param("id");
  const body = await c.req.json();

  const { success, data } = serviceUpdateSchema.safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  await requireOwnService(id, organization.id);

  await database.update(serviceTable).set(data).where(eq(serviceTable.id, id));
  const service = await database.query.service.findFirst({
    where: { id },
    ...serviceDetails(user.id),
  });

  if (!service) {
    return c.json({ message: "Service not found after update." }, 404);
  }

  await indexEmbeddings(
    (vector) => insertEmbedding("service", service.id, vector),
    service.name,
    service.tagline,
    service.description,
  );

  return c.json(toService(service));
});

// Get service
services.get("/:id", async (c) => {
  const { userId } = getAuth(c);
  const id = c.req.param("id");
  if (!(await findVisibleService(c, id))) return c.json({ message: "Service not found." }, 404);

  const service = await database.query.service.findFirst({
    where: {
      id,
    },
    ...serviceDetails(userId),
  });

  if (!service) {
    return c.json({ message: "Service not found." }, 404);
  }

  return c.json(toService(service));
});

// Delete service
services.delete("/:id", async (c) => {
  const user = await getUser(c);
  const organization = await getOrganization(c);

  if (!user || !organization) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const id = c.req.param("id");

  await requireOwnService(id, organization.id);

  await database.delete(serviceTable).where(eq(serviceTable.id, id));

  return c.json({ message: "Service deleted." });
});

// Get service's orders
services.get("/:id/orders", async (c) => {
  const id = c.req.param("id");
  if (!getAuth(c).userId) return c.json({ message: "Unauthorized." }, 401);

  const { service, isMember } = await getServiceAccess(c, id);
  if (!service) return c.json({ message: "Service not found." }, 404);
  if (!isMember) return c.json({ message: "Only members of the service's organization can see its orders." }, 403);

  const orders = await database.query.order.findMany({
    limit: 200,
    where: {
      serviceId: id,
    },
    with: {
      user: publicUser,
      service: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return c.json(orders);
});

// Get similar services
services.get("/:id/similar", async (c) => {
  const id = c.req.param("id");

  const service = await findVisibleService(c, id);

  if (!service) {
    return c.json({ message: "Service not found." }, 404);
  }

  const { userId } = getAuth(c);
  const getFallback = async () => (await getPopularServices(userId, 1, 10)).filter((item) => item.id !== id);
  if (!(await withinLimit(c.env.SEARCH_LIMIT, getCallerKey(c)))) return c.json(await getFallback());

  let similarities: Awaited<ReturnType<typeof searchEmbeddings>>;

  try {
    similarities = await searchEmbeddings(
      "service",
      await generateEmbedding(service.name, service.tagline, service.description),
    );
  } catch (error) {
    logError("similar_services_failed", error, { serviceId: id });
    return c.json(await getFallback());
  }

  const services = await getSimilarServices(userId, similarities);
  return c.json(services.filter((service) => service.id !== id));
});

// Like service
services.post("/:id/like", async (c) => {
  const user = await getUser(c);

  if (!user) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const id = c.req.param("id");

  const service = await findVisibleService(c, id);

  if (!service) {
    return c.json({ message: "Service not found." }, 404);
  }

  const like = await database.query.serviceLike.findFirst({
    where: { userId: user.id, serviceId: service.id },
  });

  if (like) {
    return c.json({ message: "Service already liked." }, 400);
  }

  await database.insert(serviceLike).values({ userId: user.id, serviceId: id });

  return c.json({ message: "Service liked." });
});

// Unlike service
services.post("/:id/unlike", async (c) => {
  const user = await getUser(c);

  if (!user) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const id = c.req.param("id");

  const service = await findVisibleService(c, id);

  if (!service) {
    return c.json({ message: "Service not found." }, 404);
  }

  const like = await database.query.serviceLike.findFirst({
    where: { userId: user.id, serviceId: service.id },
  });

  if (!like) {
    return c.json({ message: "Service not liked." }, 400);
  }

  await database.delete(serviceLike).where(and(eq(serviceLike.userId, user.id), eq(serviceLike.serviceId, service.id)));

  return c.json({ message: "Service unliked." });
});

export default services;
