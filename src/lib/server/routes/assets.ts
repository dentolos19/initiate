import { Hono } from "hono";
import { z } from "zod";

import { database } from "#/lib/database/database.server";
import { canUseRoom, getAssetRoom } from "#/lib/server/access/assets";
import { createLimitMiddleware } from "#/lib/server/middlewares";

const assets = new Hono<{ Bindings: Env }>();

const MAX_UPLOAD_SIZE = 50 * 1024 * 1024;
const uploadSchema = z.object({
  file: z.instanceof(File).refine((file) => file.name.length <= 255 && file.type.length <= 255),
  // Set for a file sent in a conversation, so only its participants can open it.
  roomId: z.string().min(1).max(100).optional(),
});

// Upload file
assets.post("/", createLimitMiddleware("UPLOAD_LIMIT"), async (c) => {
  const { auth } = c.var;
  const { bucket } = c.var.integrations;

  if (!auth.userId) {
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

  if (data.roomId && !(await canUseRoom(database, data.roomId, auth.userId))) {
    return c.json({ message: "You are not a participant in this room." }, 403);
  }

  const result = await bucket.uploadFile(data.file, data.roomId);
  return c.json(result);
});

// Get file
assets.get("/:id", async (c) => {
  const { auth } = c.var;
  const { bucket } = c.var.integrations;

  if (!auth.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const id = c.req.param("id");
  const name = c.req.query("name");
  const object = await c.env.BUCKET.head(id);
  const roomId = object && getAssetRoom(object);

  // Answers as if the file does not exist, so nobody can find out what others shared.
  if (!object || (roomId && !(await canUseRoom(database, roomId, auth.userId)))) {
    return c.json({ message: "Asset not found." }, 404);
  }

  const result = await bucket.getFile(id, name);
  return c.json(result);
});

export default assets;
