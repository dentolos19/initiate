import { Hono } from "hono";
import { z } from "zod";

import { createLimitMiddleware } from "#/lib/server/middlewares.js";

const assets = new Hono<{ Bindings: Env }>();

const MAX_UPLOAD_SIZE = 50 * 1024 * 1024;
const uploadSchema = z.object({
  file: z.instanceof(File).refine((file) => file.name.length <= 255 && file.type.length <= 255),
});

// Upload file
assets.post("/", createLimitMiddleware("UPLOAD_LIMIT"), async (c) => {
  const { auth } = c.var;
  const { bucket } = c.var.integrations;

  if (!auth?.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const form = await c.req.formData();
  const formData = Object.fromEntries(form.entries());

  const { success, data } = uploadSchema.safeParse(formData);

  if (!success) {
    return c.json({ message: "Invalid form data." }, 400);
  }
  if (data.file.size > MAX_UPLOAD_SIZE) {
    return c.json({ message: "Files can be at most 50 MB." }, 413);
  }

  const result = await bucket.uploadFile(data.file);
  return c.json(result);
});

// Get file
assets.get("/:id", async (c) => {
  const { bucket } = c.var.integrations;

  const id = c.req.param("id");
  const name = c.req.query("name");

  const result = await bucket.getFile(id, name);
  return c.json(result);
});

export default assets;
