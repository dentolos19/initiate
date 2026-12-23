import { eq } from "drizzle-orm";
import { Hono } from "hono";

import { publicUser } from "#/lib/database/query-fragments.js";
import { organizationReview } from "#/lib/database/schema.js";
import { getAuth } from "#/lib/server/integrations/auth.js";
import { database } from "#/lib/server/integrations/database.js";
import { reviewSchema } from "#/lib/server/lib/schema.js";
import { checkMembership } from "#/lib/server/lib/utils.js";

const organizationReviews = new Hono();

// Create review
organizationReviews.post("/:organizationId/reviews", async (c) => {
  const auth = getAuth(c);
  const organizationId = c.req.param("organizationId");
  const body = await c.req.json();

  if (!auth?.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const { success, data } = reviewSchema.safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  const organization = await database.query.organization.findFirst({
    where: { id: organizationId },
    columns: { id: true },
  });

  if (!organization) {
    return c.json({ message: "Organization not found." }, 404);
  }

  if (await checkMembership(auth.userId, organizationId)) {
    return c.json({ message: "You cannot review your own organization." }, 403);
  }

  const existingReview = await database.query.organizationReview.findFirst({
    where: { organizationId, userId: auth.userId },
    columns: { id: true },
  });
  if (existingReview) {
    return c.json({ message: "You already reviewed this organization. Edit your review instead." }, 409);
  }

  const [createdReview] = await database
    .insert(organizationReview)
    .values({
      ...data,
      userId: auth.userId,
      organizationId: organizationId,
    })
    .returning({ id: organizationReview.id });
  const review = await database.query.organizationReview.findFirst({
    where: { id: createdReview.id },
    with: { user: publicUser },
  });

  return c.json(review);
});

// Get all reviews for an organization
organizationReviews.get("/:organizationId/reviews", async (c) => {
  const organizationId = c.req.param("organizationId");

  const reviews = await database.query.organizationReview.findMany({
    where: {
      organizationId: organizationId,
    },
    with: {
      user: publicUser,
    },
    orderBy: { createdAt: "desc" },
    limit: 200,
  });

  return c.json(reviews);
});

// Update a review
organizationReviews.put("/:organizationId/reviews/:reviewId", async (c) => {
  const auth = getAuth(c);
  const organizationId = c.req.param("organizationId");
  const reviewId = c.req.param("reviewId");

  if (!auth?.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const body = await c.req.json();

  const { success, data } = reviewSchema.safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  const review = await database.query.organizationReview.findFirst({
    where: {
      id: reviewId,
      organizationId: organizationId,
    },
  });

  if (!review) {
    return c.json({ message: "Review not found." }, 404);
  }

  if (review.userId !== auth.userId) {
    return c.json({ message: "You can only update your own reviews." }, 403);
  }

  await database.update(organizationReview).set(data).where(eq(organizationReview.id, reviewId));
  const updatedReview = await database.query.organizationReview.findFirst({
    where: { id: reviewId },
    with: { user: publicUser },
  });

  return c.json(updatedReview);
});

// Delete a review
organizationReviews.delete("/:organizationId/reviews/:reviewId", async (c) => {
  const auth = getAuth(c);
  const organizationId = c.req.param("organizationId");
  const reviewId = c.req.param("reviewId");

  if (!auth?.userId) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const review = await database.query.organizationReview.findFirst({
    where: {
      id: reviewId,
      organizationId: organizationId,
    },
  });

  if (!review) {
    return c.json({ message: "Review not found." }, 404);
  }

  if (review.userId !== auth.userId) {
    return c.json({ message: "You can only delete your own reviews." }, 403);
  }

  await database.delete(organizationReview).where(eq(organizationReview.id, reviewId));

  return c.json({ message: "Review deleted successfully." });
});

export default organizationReviews;
