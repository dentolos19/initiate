import { z } from "zod";

const baseSchema = z.object({
  currency: z.string().min(1),
  nickname: z.string().optional(),
});

const oneTimePriceSchema = baseSchema.extend({
  type: z.literal("one_time"),
  unit_amount: z.number().int().positive(),
});

const recurringSchema = z.object({
  interval: z.enum(["day", "week", "month", "year"]),
  interval_count: z.number().int().positive().default(1),
  usage_type: z.enum(["licensed", "metered"]).optional(),
});

const recurringPriceSchema = baseSchema.extend({
  type: z.literal("recurring"),
  unit_amount: z.number().int().positive(),
  recurring: recurringSchema,
});

const tieredPriceSchema = baseSchema.extend({
  type: z.literal("tiered"),
  tiers_mode: z.enum(["graduated", "volume"]).default("volume"),
  recurring: recurringSchema,
  tiers: z
    .array(
      z.object({
        up_to: z.union([z.literal("inf"), z.number().int().positive()]),
        unit_amount: z.number().int().positive(),
      }),
    )
    .nonempty(),
});

export const priceSchema = z.discriminatedUnion("type", [oneTimePriceSchema, recurringPriceSchema, tieredPriceSchema]);

export type Price = z.infer<typeof priceSchema>;

export const currencySchema = z.enum(["sgd", "myr", "usd", "eur", "krw", "cny", "vnd"]);

export type Currency = z.infer<typeof currencySchema>;

/** An amount in cents, as `sumByCurrency` gives it. */
export const sumSchema = z.object({ amount: z.number(), currency: z.string() });

export const userTypeSchema = z.enum(["user", "customer", "investor", "company", "admin"]);
export const organizationTypeSchema = z.enum(["startup", "business"]);
export const serviceTypeSchema = z.enum(["api", "mcp", "saas", "other"]);
export const serviceStatusSchema = z.enum(["draft", "unlisted", "published"]);
export const orderStatusSchema = z.enum([
  "draft",
  "pending",
  "proposed",
  "confirmed",
  "completed",
  "cancelled",
  "rejected",
]);

export type ServiceType = z.infer<typeof serviceTypeSchema>;
export type ServiceStatus = z.infer<typeof serviceStatusSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const stringArraySchema = z
  .string()
  .array()
  .nullish()
  .transform((value) => value ?? []);

const emailArraySchema = z
  .string()
  .email()
  .array()
  .nullish()
  .transform((value) => value ?? []);

export const organizationSchema = z.object({
  id: z.string(),
  imageUrl: z.string().nullish(),
  bannerUrl: z.string().nullish(),
  name: z.string(),
  tagline: z.string().nullish(),
  description: z.string().nullish(),
  type: organizationTypeSchema.default("startup"),
  verified: z.boolean().default(false),
  tags: stringArraySchema,
  likes: z.number().default(0),
  isLiked: z.boolean().default(false),

  // Optional
  similarity: z.number().default(0),
});

export const userSchema = z
  .object({
    id: z.string(),
    imageUrl: z.string().nullish(),
    bannerUrl: z.string().nullish(),
    firstName: z.string(),
    lastName: z.string().nullish(),
    email: z.string().email().nullish(),
    emails: emailArraySchema,
    type: userTypeSchema.nullish(),
    location: z.string().nullish(),
    tagline: z.string().nullish(),
    description: z.string().nullish(),
    prompt: z.string().nullish(),
    followers: z.number().default(0),
    following: z.number().default(0),
    isFollowing: z.boolean().default(false),

    // Optional
    similarity: z.number().default(0),
  })
  .transform((user) => {
    const lastName = user.lastName ?? "";
    const emails = user.emails.length > 0 ? user.emails : user.email ? [user.email] : [];

    return {
      ...user,
      emails,
      fullName: `${user.firstName} ${lastName}`.trim(),
      lastName,
    };
  });

export type Organization = z.infer<typeof organizationSchema>;
export type User = z.infer<typeof userSchema>;

export const servicePlanSchema = z.object({
  id: z.string(),
  serviceId: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  status: z.string().default("active"),
  default: z.boolean().default(false),

  priceReference: z.string().nullish(),
  priceData: priceSchema.nullish(),
});

export const serviceSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  imageUrl: z.string().nullish(),
  bannerUrl: z.string().nullish(),
  name: z.string(),
  tagline: z.string().nullish(),
  description: z.string().nullish(),
  type: serviceTypeSchema.default("other"),
  status: serviceStatusSchema.default("draft"),
  tags: stringArraySchema,
  verified: z.boolean().default(false),
  plan: servicePlanSchema.nullish(),
  orders: z.number().default(0),
  likes: z.number().default(0),
  isLiked: z.boolean().default(false),

  // Optional
  summary: z.string().nullish(),
  /** How close the meaning is to the search. A match on the words themselves is exactly 1, which is not a score. */
  similarity: z.number().default(0),
});

export type ServicePlan = z.infer<typeof servicePlanSchema>;
export type Service = z.infer<typeof serviceSchema>;

export const organizationReviewSchema = z.object({
  id: z.string(),
  userId: z.string(),
  organizationId: z.string(),
  title: z.string(),
  message: z.string(),
  stars: z.number().min(1).max(5),
  createdAt: z.string().datetime(),

  // Relationships
  user: userSchema,
});

export const serviceReviewSchema = z.object({
  id: z.string(),
  userId: z.string(),
  serviceId: z.string(),
  title: z.string(),
  message: z.string(),
  stars: z.number().min(1).max(5),
  updatedAt: z.string().datetime(),
  createdAt: z.string().datetime(),

  // Relationships
  user: userSchema,
});

export type OrganizationReview = z.infer<typeof organizationReviewSchema>;
export type ServiceReview = z.infer<typeof serviceReviewSchema>;

export const resourceDocumentationSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const resourceGrantSchema = z.object({
  id: z.string(),
  name: z.string(),
  provider: z.string(),
  location: z.string().nullish(),
  description: z.string().nullish(),
  grant: z.string().nullish(),
  criteria: stringArraySchema,
  process: stringArraySchema,
  websiteUrl: z.string().nullish(),
  applyUrl: z.string().nullish(),
  providerEmail: z.string().nullish(),
  providerPhone: z.string().nullish(),
  deadlineAt: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type ResourceDocumentation = z.infer<typeof resourceDocumentationSchema>;
export type ResourceGrant = z.infer<typeof resourceGrantSchema>;
