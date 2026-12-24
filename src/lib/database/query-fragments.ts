import { sql } from "drizzle-orm";

import {
  communityComment,
  communityLike,
  communityPost,
  order,
  organization,
  organizationLike,
  service,
  serviceLike,
  user,
  userFollow,
} from "#/lib/database/schema";

const communityPostCountExtras = {
  commentsCount: (post: typeof communityPost) =>
    sql<number>`(select count(*) from ${communityComment} where ${communityComment.postId} = ${post.id})`.mapWith(
      Number,
    ),
  likesCount: (post: typeof communityPost) =>
    sql<number>`(select count(*) from ${communityLike} where ${communityLike.postId} = ${post.id})`.mapWith(Number),
};

export const organizationCountExtras = {
  likesCount: (row: typeof organization) =>
    sql<number>`(select count(*) from ${organizationLike} where ${organizationLike.organizationId} = ${row.id})`.mapWith(
      Number,
    ),
  ordersCount: (row: typeof organization) =>
    sql<number>`(select count(*) from ${order} where ${order.organizationId} = ${row.id})`.mapWith(Number),
};

export const serviceCountExtras = {
  likesCount: (row: typeof service) =>
    sql<number>`(select count(*) from ${serviceLike} where ${serviceLike.serviceId} = ${row.id})`.mapWith(Number),
  ordersCount: (row: typeof service) =>
    sql<number>`(select count(*) from ${order} where ${order.serviceId} = ${row.id})`.mapWith(Number),
};

export const userCountExtras = {
  followersCount: (row: typeof user) =>
    sql<number>`(select count(*) from ${userFollow} where ${userFollow.followId} = ${row.id})`.mapWith(Number),
  followingsCount: (row: typeof user) =>
    sql<number>`(select count(*) from ${userFollow} where ${userFollow.userId} = ${row.id})`.mapWith(Number),
};

/** The user columns anyone may read. The email, prompt, settings, and account type stay with the user. */
export const publicUser = {
  columns: {
    id: true,
    firstName: true,
    lastName: true,
    description: true,
    tagline: true,
    location: true,
    bannerUrl: true,
    imageUrl: true,
    createdAt: true,
    updatedAt: true,
  },
} as const;

/** The organization columns anyone may read, without the payment account and auth metadata. */
export const publicOrganization = {
  columns: {
    id: true,
    name: true,
    slug: true,
    type: true,
    description: true,
    tagline: true,
    tags: true,
    location: true,
    verified: true,
    bannerUrl: true,
    imageUrl: true,
    createdAt: true,
    updatedAt: true,
  },
} as const;

type UserId = string | null | undefined;

/** A post with its author, its counts, and whether the caller liked it. */
export const postDetails = (userId: UserId) =>
  ({
    extras: communityPostCountExtras,
    with: {
      user: publicUser,
      organization: publicOrganization,
      likes: userId ? { where: { userId } } : false,
    },
  }) as const;

export function toPost<T extends { commentsCount: number; likes?: unknown[]; likesCount: number }>(row: T) {
  const { likes, ...post } = row;
  return { ...post, comments: row.commentsCount, likes: row.likesCount, liked: Boolean(likes?.length) };
}

/** An organization with its counts, and whether the caller liked it. */
export const organizationDetails = (userId: UserId) =>
  ({
    ...publicOrganization,
    extras: organizationCountExtras,
    with: { likes: userId ? { where: { userId } } : false },
  }) as const;

export function toOrganization<T extends { likes?: unknown[]; likesCount: number }>(row: T) {
  const { likes, ...organization } = row;
  return { ...organization, likes: row.likesCount, isLiked: Boolean(likes?.length) };
}

/** A service with its default plan, its counts, and whether the caller liked it. */
export const serviceDetails = (userId: UserId) =>
  ({
    extras: serviceCountExtras,
    with: {
      organization: { columns: { verified: true } },
      likes: userId ? { where: { userId } } : false,
      plans: { where: { default: true }, limit: 1 },
    },
  }) as const;

export function toService<
  T extends {
    likes?: unknown[];
    likesCount: number;
    ordersCount: number;
    organization: { verified: boolean } | null;
    plans: unknown[];
  },
>(row: T) {
  const { likes, ...service } = row;
  return {
    ...service,
    verified: row.organization?.verified ?? false,
    plan: (row.plans[0] ?? null) as T["plans"][number] | null,
    orders: row.ordersCount,
    likes: row.likesCount,
    isLiked: Boolean(likes?.length),
  };
}

/** A user's counts, and whether the caller follows them. Choose the columns separately. */
export const userDetails = (userId: UserId) =>
  ({
    extras: userCountExtras,
    with: { followers: userId ? { where: { userId } } : false },
  }) as const;

export function toUser<T extends { followers?: unknown[]; followersCount: number; followingsCount: number }>(row: T) {
  const { followers, ...user } = row;
  return {
    ...user,
    followers: row.followersCount,
    following: row.followingsCount,
    isFollowing: Boolean(followers?.length),
  };
}
