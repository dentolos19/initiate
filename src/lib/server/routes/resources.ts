import { eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { z } from "zod";

import { resourceDocumentation, resourceGrant } from "#/lib/database/schema.js";
import { HttpError } from "#/lib/http.server.js";
import { database, insertEmbedding } from "#/lib/server/integrations/database.js";
import { indexEmbeddings } from "#/lib/server/lib/embeddings.js";
import { getUser } from "#/lib/server/lib/utils.js";
import { createLimitMiddleware } from "#/lib/server/middlewares.js";
import { toWebUrl } from "#/lib/utils.js";

const resources = new Hono();

const linkMessage = "Enter a web address that starts with https://.";
const linkSchema = z
  .string()
  .max(2000)
  .refine((address) => !address.trim() || toWebUrl(address) !== undefined, linkMessage)
  .optional();

/** Says which field is wrong only for links, since the editor already checks the rest. */
function describeProblem(error: z.ZodError) {
  return error.issues.some((issue) => issue.message === linkMessage) ? linkMessage : "Invalid request body.";
}

const grantSchema = z.object({
  name: z.string().min(1).max(300),
  provider: z.string().min(1).max(300),
  location: z.string().max(300).optional(),
  description: z.string().max(20_000).optional(),
  grant: z.string().max(300).optional(),
  criteria: z.array(z.string().max(2000)).max(100).default([]),
  process: z.array(z.string().max(2000)).max(100).default([]),
  websiteUrl: linkSchema,
  applyUrl: linkSchema,
  providerEmail: z.string().max(300).optional(),
  providerPhone: z.string().max(100).optional(),
  deadlineAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    .optional(),
  confirmation: z.literal("confirm"),
});
const documentationSchema = z.object({
  name: z.string().min(1).max(300),
  description: z.string().max(100_000).optional(),
  confirmation: z.literal("confirm"),
});

function indexGrant(grant: typeof resourceGrant.$inferSelect) {
  return indexEmbeddings(
    (vector) => insertEmbedding("resourceGrant", grant.id, vector),
    grant.name,
    grant.description,
    grant.provider,
    grant.location,
  );
}

async function requireAdmin(c: Context) {
  const user = await getUser(c);
  if (user?.type !== "admin") throw new HttpError(user ? 403 : 401, "Only administrators can change resources.");
}

// Create a grant
resources.post("/grants", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  await requireAdmin(c);

  const { success, data, error } = grantSchema.safeParse(await c.req.json());
  if (!success) return c.json({ message: describeProblem(error) }, 400);

  const { confirmation: _confirmation, deadlineAt, ...grantData } = data;
  const [grant] = await database
    .insert(resourceGrant)
    .values({ ...grantData, deadlineAt: deadlineAt ? new Date(deadlineAt) : null })
    .returning();
  await indexGrant(grant);

  return c.json(grant);
});

// Get all grants
resources.get("/grants", async (c) => {
  const grants = await database.query.resourceGrant.findMany({ orderBy: { createdAt: "desc" } });
  return c.json(grants);
});

// Update a grant
resources.put("/grants/:id", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  await requireAdmin(c);

  const { success, data, error } = grantSchema.safeParse(await c.req.json());
  if (!success) return c.json({ message: describeProblem(error) }, 400);

  const { confirmation: _confirmation, deadlineAt, ...grantData } = data;
  const [grant] = await database
    .update(resourceGrant)
    .set({ ...grantData, deadlineAt: deadlineAt ? new Date(deadlineAt) : null })
    .where(eq(resourceGrant.id, c.req.param("id")))
    .returning();
  if (!grant) return c.json({ message: "Grant not found." }, 404);
  await indexGrant(grant);

  return c.json(grant);
});

// Delete a grant
resources.delete("/grants/:id", async (c) => {
  await requireAdmin(c);

  const id = c.req.param("id");
  const [grant] = await database
    .delete(resourceGrant)
    .where(eq(resourceGrant.id, id))
    .returning({ id: resourceGrant.id });
  if (!grant) return c.json({ message: "Grant not found." }, 404);

  return c.json({ message: "Grant deleted.", deletedId: id });
});

// Create a documentation
resources.post("/documentation", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  await requireAdmin(c);

  const { success, data } = documentationSchema.safeParse(await c.req.json());
  if (!success) return c.json({ message: "Invalid request body." }, 400);

  const [document] = await database
    .insert(resourceDocumentation)
    .values({ name: data.name, description: data.description })
    .returning();
  return c.json(document);
});

// Update a documentation
resources.put("/documentation/:id", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  await requireAdmin(c);

  const { success, data } = documentationSchema.safeParse(await c.req.json());
  if (!success) return c.json({ message: "Invalid request body." }, 400);

  const [document] = await database
    .update(resourceDocumentation)
    .set({ name: data.name, description: data.description })
    .where(eq(resourceDocumentation.id, c.req.param("id")))
    .returning();
  return document ? c.json(document) : c.json({ message: "Documentation not found." }, 404);
});

// Delete a documentation
resources.delete("/documentation/:id", async (c) => {
  await requireAdmin(c);

  const id = c.req.param("id");
  const [document] = await database
    .delete(resourceDocumentation)
    .where(eq(resourceDocumentation.id, id))
    .returning({ id: resourceDocumentation.id });
  if (!document) return c.json({ message: "Documentation not found." }, 404);

  return c.json({ message: "Documentation deleted.", deletedId: id });
});

// Get all documentation
resources.get("/documentation", async (c) => {
  const docs = await database.query.resourceDocumentation.findMany({ orderBy: { createdAt: "desc" } });
  return c.json(docs);
});

export default resources;
