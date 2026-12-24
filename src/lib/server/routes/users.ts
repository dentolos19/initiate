import { and, eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { z } from "zod";

import { database, insertEmbedding } from "#/lib/database/database.server";
import {
  organizationDetails,
  postDetails,
  publicOrganization,
  publicUser,
  serviceDetails,
  toOrganization,
  toPost,
  toService,
  toUser,
  userCountExtras,
  userDetails,
} from "#/lib/database/query-fragments";
import { order, user as userTable, userFollow } from "#/lib/database/schema";
import { HttpError } from "#/lib/http.server";
import { sumByCurrency } from "#/lib/money";
import { getAuth } from "#/lib/server/auth";
import { indexEmbeddings } from "#/lib/server/integrations/embeddings";
import { createLimitMiddleware } from "#/lib/server/middlewares";
import { searchUsers } from "#/lib/server/search";
import { getPagination } from "#/lib/server/utils";
import { getFullName } from "#/lib/utils";

const users = new Hono();

/** Resolves `current` to the caller. */
function resolveUserId(c: Context, id: string) {
  return (id === "current" && getAuth(c).userId) || id;
}

/** Answers the caller's own ID, and rejects a request for anyone else's records. */
function getOwnUserId(c: Context, id: string, records: "invoices" | "orders") {
  const { userId } = getAuth(c);
  if (!userId) throw new HttpError(401, `Sign in to view ${records}.`);
  if (resolveUserId(c, id) !== userId) throw new HttpError(403, `You can only view your own ${records}.`);
  return userId;
}

async function userExists(id: string) {
  return Boolean(await database.query.user.findFirst({ where: { id }, columns: { id: true } }));
}

// Search users
users.get("/search", async (c) => {
  const query = c.req.query("query");
  const { page, limit } = getPagination(c);

  if (!query) {
    return c.json({ message: "Search query is required." }, 400);
  }

  const result = await searchUsers(c, query, page, limit);
  return c.json(result);
});

// Query users
users.get("/", async (c) => {
  const auth = getAuth(c);
  const query = c.req.query("query");
  const { page, limit } = getPagination(c);

  if (query) return c.json(await searchUsers(c, query, page, limit));

  const users = await database.query.user.findMany({
    ...publicUser,
    offset: (page - 1) * limit,
    limit,
    ...userDetails(auth.userId),
  });

  return c.json(users.map(toUser));
});

// Get user
users.get("/:id", async (c) => {
  const auth = getAuth(c);

  const id = resolveUserId(c, c.req.param("id"));

  // Only the user reads their own email, prompt, and settings.
  const user = await database.query.user.findFirst({
    ...(auth.userId === id ? {} : publicUser),
    where: {
      id,
    },
    ...userDetails(auth.userId),
  });

  if (!user) return c.json({ message: "User not registered." }, 404);

  return c.json(toUser(user));
});

// Update user
users.put("/:id", createLimitMiddleware("SEARCH_LIMIT"), async (c) => {
  const auth = getAuth(c);
  if (!auth.userId) {
    return c.json({ message: "Sign in to update your profile." }, 401);
  }

  const requestedId = c.req.param("id");
  if (requestedId !== "current" && requestedId !== auth.userId) {
    return c.json({ message: "You can only update your own profile." }, 403);
  }
  const id = auth.userId;

  const body = await c.req.json();

  const { success, data } = z
    .object({
      bannerUrl: z.string().max(2000).optional(),
      description: z.string().max(100_000).optional(),
      firstName: z.string().trim().min(1).max(100).optional(),
      lastName: z.string().trim().max(100).nullable().optional(),
      location: z.string().max(200).optional(),
      prompt: z.string().max(10_000).optional(),
      tagline: z.string().max(500).optional(),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  await database.update(userTable).set(data).where(eq(userTable.id, id));
  const user = await database.query.user.findFirst({
    where: { id },
    ...userDetails(auth.userId),
  });
  if (!user) {
    return c.json({ message: "User not found." }, 404);
  }

  await indexEmbeddings((vector) => insertEmbedding("user", user.id, vector), getFullName(user), user.description);

  return c.json(toUser(user));
});

// Get user's organizations
users.get("/:id/organizations", async (c) => {
  const auth = getAuth(c);

  const id = resolveUserId(c, c.req.param("id"));

  if (!(await userExists(id))) return c.json({ message: "User not found." }, 404);

  const memberships = await database.query.authMember.findMany({ where: { userId: id } });

  const organizations = (
    await database.query.organization.findMany({
      where: {
        id: {
          in: memberships.map((membership) => membership.organizationId),
        },
      },
      ...organizationDetails(auth.userId),
    })
  ).map(toOrganization);

  return c.json(organizations);
});

// Get user's services
users.get("/:id/services", async (c) => {
  const auth = getAuth(c);

  const id = resolveUserId(c, c.req.param("id"));

  const { page, limit } = getPagination(c);

  if (!(await userExists(id))) return c.json({ message: "User not found." }, 404);

  const services = (
    await database.query.serviceLike.findMany({
      offset: (page - 1) * limit,
      limit,
      where: {
        userId: id,
      },
      with: { service: serviceDetails(auth.userId) },
      orderBy: {
        createdAt: "desc",
      },
    })
  ).flatMap(({ service }) => (service && service.status !== "draft" ? [toService(service)] : []));

  return c.json(services);
});

// Get user's orders
users.get("/:id/orders", async (c) => {
  const id = getOwnUserId(c, c.req.param("id"), "orders");

  const filter = c.req.query("filter");

  const orders = await database.query.order.findMany({
    where: {
      userId: id,
      ...(filter && z.enum(["pending", "confirmed", "completed"]).safeParse(filter).success ? { status: filter } : {}),
    },
    orderBy: {
      createdAt: "desc",
    },
    limit: 200,
    with: {
      service: {
        with: {
          organization: publicOrganization,
        },
      },
      organization: publicOrganization,
    },
  });

  return c.json(orders);
});

// Get user's order statistics
users.get("/:id/orders/statistics", async (c) => {
  const id = getOwnUserId(c, c.req.param("id"), "orders");

  const [totalOrders, pendingOrders, confirmedOrders, completedOrders] = await Promise.all([
    database.$count(order, eq(order.userId, id)),
    database.$count(order, and(eq(order.userId, id), eq(order.status, "pending"))),
    database.$count(order, and(eq(order.userId, id), eq(order.status, "confirmed"))),
    database.$count(order, and(eq(order.userId, id), eq(order.status, "completed"))),
  ]);

  return c.json({
    totalOrders,
    pendingConfirmation: pendingOrders,
    pendingCompletion: confirmedOrders,
    completedOrders,
  });
});

// Get user's community posts
users.get("/:id/posts", async (c) => {
  const auth = getAuth(c);

  const id = resolveUserId(c, c.req.param("id"));

  const { page, limit } = getPagination(c);

  const posts = (
    await database.query.communityPost.findMany({
      where: {
        userId: id,
      },
      orderBy: {
        createdAt: "desc",
      },
      offset: (page - 1) * limit,
      limit,
      ...postDetails(auth.userId),
    })
  ).map(toPost);

  return c.json(posts);
});

// Get user's proposals
users.get("/:id/proposals", async (c) => {
  const id = resolveUserId(c, c.req.param("id"));

  const { page, limit } = getPagination(c);

  const proposals = await database.query.communityProposal.findMany({
    where: {
      userId: id,
    },
    orderBy: {
      createdAt: "desc",
    },
    offset: (page - 1) * limit,
    limit,
    with: {
      user: publicUser,
      organization: publicOrganization,
      post: {
        columns: {
          id: true,
          title: true,
        },
      },
    },
  });

  return c.json(proposals);
});

// Get user's invoices
users.get("/:id/invoices", async (c) => {
  const id = getOwnUserId(c, c.req.param("id"), "invoices");

  const { page, limit } = getPagination(c);
  const status = c.req.query("status");

  const invoices = await database.query.orderInvoice.findMany({
    where: {
      userId: id,
      ...(status ? { status } : {}),
    },
    orderBy: {
      createdAt: "desc",
    },
    offset: (page - 1) * limit,
    limit,
    with: {
      order: {
        with: {
          service: {
            with: {
              organization: publicOrganization,
            },
          },
        },
      },
    },
  });

  return c.json(invoices);
});

// Get user's invoice statistics
users.get("/:id/invoices/statistics", async (c) => {
  const id = getOwnUserId(c, c.req.param("id"), "invoices");

  const invoiceRows = await database.query.orderInvoice.findMany({
    where: { userId: id },
    columns: { amount: true, currency: true, status: true },
  });
  const totalInvoices = invoiceRows.length;
  const draftInvoices = invoiceRows.filter((invoice) => invoice.status === "draft").length;
  const openInvoices = invoiceRows.filter((invoice) => invoice.status === "open").length;
  const paidInvoices = invoiceRows.filter((invoice) => invoice.status === "paid").length;
  const refundedInvoices = invoiceRows.filter((invoice) => invoice.status === "refunded").length;
  const sum = (status?: string) => sumByCurrency(invoiceRows.filter((invoice) => !status || invoice.status === status));
  const amounts = { open: sum("open"), paid: sum("paid"), refunded: sum("refunded"), total: sum() };

  return c.json({
    totalInvoices,
    draftInvoices,
    openInvoices,
    paidInvoices,
    refundedInvoices,
    amounts,
  });
});

// Get user followings
users.get("/:id/followers", async (c) => {
  const id = resolveUserId(c, c.req.param("id"));

  const { page, limit } = getPagination(c);

  if (!(await userExists(id))) return c.json({ message: "User not found." }, 404);

  const relations = await database.query.userFollow.findMany({
    where: {
      followId: id,
    },
    with: {
      user: publicUser,
    },
    offset: (page - 1) * limit,
    limit,
  });

  return c.json(relations.map((follow) => follow.user));
});

// Get user followers
users.get("/:id/followings", async (c) => {
  const id = resolveUserId(c, c.req.param("id"));

  const { page, limit } = getPagination(c);

  if (!(await userExists(id))) return c.json({ message: "User not found." }, 404);

  const relations = await database.query.userFollow.findMany({
    where: {
      userId: id,
    },
    with: {
      follow: publicUser,
    },
    offset: (page - 1) * limit,
    limit,
  });

  return c.json(relations.map((follow) => follow.follow));
});

// Follow user
users.post("/:id/follow", async (c) => {
  const auth = getAuth(c);

  if (!auth.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const id = c.req.param("id");

  const user = await database.query.user.findFirst({
    ...publicUser,
    extras: userCountExtras,
    where: {
      id,
    },
  });

  if (!user) {
    return c.json({ message: "User not found." }, 404);
  }

  if (auth.userId === user.id) {
    return c.json({ message: "You cannot follow yourself." }, 400);
  }

  const follow = await database.query.userFollow.findFirst({
    where: { userId: auth.userId, followId: user.id },
  });

  if (follow) {
    return c.json({ message: "User is already being followed." }, 400);
  }

  await database.insert(userFollow).values({ userId: auth.userId, followId: user.id });

  return c.json({
    ...user,
    followers: user.followersCount + 1,
    following: user.followingsCount,
    isFollowing: true,
  });
});

// Unfollow user
users.post("/:id/unfollow", async (c) => {
  const auth = getAuth(c);

  if (!auth.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const id = c.req.param("id");

  const user = await database.query.user.findFirst({
    ...publicUser,
    extras: userCountExtras,
    where: {
      id,
    },
  });

  if (!user) {
    return c.json({ message: "User not found." }, 404);
  }

  if (auth.userId === user.id) {
    return c.json({ message: "You cannot unfollow yourself." }, 400);
  }

  const follow = await database.query.userFollow.findFirst({
    where: { userId: auth.userId, followId: user.id },
  });

  if (!follow) {
    return c.json({ message: "User is already not followed." }, 400);
  }

  await database.delete(userFollow).where(and(eq(userFollow.userId, auth.userId), eq(userFollow.followId, user.id)));

  return c.json({
    ...user,
    followers: user.followersCount - 1,
    following: user.followingsCount,
    isFollowing: false,
  });
});

export default users;
