import { and, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import z from "zod";

import { database } from "#/lib/database/database.server";
import { postDetails, toPost } from "#/lib/database/query-fragments";
import { communityLike, communityPost } from "#/lib/database/schema";
import { checkMembership } from "#/lib/server/access/organizations";
import { getAuth } from "#/lib/server/auth";
import { createPost, refreshPost } from "#/lib/server/community";
import { createLimitMiddleware } from "#/lib/server/middlewares";
import { getPagination } from "#/lib/server/utils";

const community = new Hono();

// Get latest posts
community.get("/latest", async (c) => {
  const auth = getAuth(c);
  const { page, limit } = getPagination(c);

  const posts = (
    await database.query.communityPost.findMany({
      offset: (page - 1) * limit,
      limit,
      orderBy: {
        createdAt: "desc",
      },
      ...postDetails(auth.userId),
    })
  ).map(toPost);

  return c.json(posts);
});

// Get popular posts
community.get("/popular", async (c) => {
  const auth = getAuth(c);
  const { page, limit } = getPagination(c);

  const posts = (
    await database.query.communityPost.findMany({
      offset: (page - 1) * limit,
      limit,
      orderBy: (post) => desc(sql`(select count(*) from ${communityLike} where ${communityLike.postId} = ${post.id})`),
      ...postDetails(auth.userId),
    })
  ).map(toPost);

  return c.json(posts);
});

// Create a new post
community.post("/", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  const auth = getAuth(c);

  if (!auth.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const body = await c.req.json();

  const { success, data } = z
    .object({
      organizationId: z.string().optional(),
      imageUrl: z.string().max(2000).optional(),
      bannerUrl: z.string().max(2000).optional(),
      title: z.string().trim().min(1).max(300),
      tags: z.string().max(100).array().max(20).optional(),
      type: z.enum(["general", "problem"]).default("general"),
      content: z.string().max(1_000_000),
      budget: z.number().positive().optional(),
      deadline: z.string().datetime().optional(),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  if (data.organizationId && !(await checkMembership(auth.userId, data.organizationId))) {
    return c.json({ message: "You are not a member of the organization." }, 403);
  }

  return c.json(
    await createPost({
      ...data,
      deadline: data.deadline ? new Date(data.deadline) : null,
      userId: auth.userId,
    }),
  );
});

// Update a post
community.put("/:id", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  const auth = getAuth(c);

  if (!auth.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const id = c.req.param("id");

  const existingPost = await database.query.communityPost.findFirst({
    where: {
      id,
    },
    columns: {
      userId: true,
    },
  });

  if (!existingPost) {
    return c.json({ message: "Post not found." }, 404);
  }

  const body = await c.req.json();

  const { success, data } = z
    .object({
      imageUrl: z.string().max(2000).optional(),
      bannerUrl: z.string().max(2000).optional(),
      title: z.string().trim().min(1).max(300),
      tags: z.string().max(100).array().max(20).optional(),
      type: z.enum(["general", "problem"]).optional(),
      content: z.string().max(1_000_000),
      budget: z.number().positive().optional(),
      deadline: z.string().datetime().optional(),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  if (existingPost.userId !== auth.userId) {
    return c.json({ message: "Not allowed." }, 403);
  }

  const { deadline, ...rest } = data;
  await database
    .update(communityPost)
    .set({
      ...rest,
      ...(deadline !== undefined ? { deadline: new Date(deadline) } : {}),
    })
    .where(eq(communityPost.id, id));

  return c.json(await refreshPost(id, auth.userId));
});

// Get a post
community.get("/:id", async (c) => {
  const auth = getAuth(c);
  const id = c.req.param("id");

  const post = await database.query.communityPost.findFirst({
    where: {
      id,
    },
    ...postDetails(auth.userId),
  });

  if (!post) {
    return c.json({ message: "Post not found." }, 404);
  }

  return c.json(toPost(post));
});

// Delete a post
community.delete("/:id", async (c) => {
  const auth = getAuth(c);
  const id = c.req.param("id");

  if (!auth.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const post = await database.query.communityPost.findFirst({
    where: {
      id,
    },
    columns: {
      id: true,
      userId: true,
      organizationId: true,
    },
  });

  if (!post) {
    return c.json({ message: "Post not found." }, 404);
  }

  if (post.userId !== auth.userId) {
    return c.json({ message: "Not allowed." }, 403);
  }

  await database.delete(communityPost).where(eq(communityPost.id, id));

  return c.json({ message: "Post deleted successfully." });
});

// Like a post
community.post("/:id/like", async (c) => {
  const auth = getAuth(c);
  const id = c.req.param("id");

  if (!auth.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const post = await database.query.communityPost.findFirst({
    where: {
      id,
    },
    columns: {
      id: true,
    },
  });

  if (!post) {
    return c.json({ message: "Post not found." }, 404);
  }

  const like = await database.query.communityLike.findFirst({
    where: { userId: auth.userId, postId: post.id },
  });

  if (like) {
    return c.json({ message: "Post already liked." }, 400);
  }

  await database.insert(communityLike).values({ userId: auth.userId, postId: post.id });

  return c.json({ message: "Post liked." });
});

// Unlike a post
community.post("/:id/unlike", async (c) => {
  const auth = getAuth(c);
  const id = c.req.param("id");

  if (!auth.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const post = await database.query.communityPost.findFirst({
    where: {
      id,
    },
    columns: {
      id: true,
    },
  });

  if (!post) {
    return c.json({ message: "Post not found." }, 404);
  }

  const like = await database.query.communityLike.findFirst({
    where: { userId: auth.userId, postId: post.id },
  });

  if (!like) {
    return c.json({ message: "Post not liked yet." }, 400);
  }

  await database.delete(communityLike).where(and(eq(communityLike.userId, auth.userId), eq(communityLike.postId, id)));

  return c.json({ message: "Post unliked." });
});

export default community;
