import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

// Routes
import { createBucketClient } from "#/lib/server/integrations/bucket.js";
import { createDatabase, runWithDatabase } from "#/lib/server/integrations/database.js";
import { createNotificationClient } from "#/lib/server/integrations/notification.js";
import { createSessionMiddleware, handleError } from "#/lib/server/middlewares.js";
import admin from "#/lib/server/routes/admin.js";
import aiChat from "#/lib/server/routes/ai-chat.js";
import ai from "#/lib/server/routes/ai.js";
import assets from "#/lib/server/routes/assets.js";
import communityComments from "#/lib/server/routes/community-comments.js";
import communityProblems from "#/lib/server/routes/community-problems.js";
import communityTopics from "#/lib/server/routes/community-topics.js";
import community from "#/lib/server/routes/community.js";
import dashboard from "#/lib/server/routes/dashboard.js";
import market from "#/lib/server/routes/market.js";
import messages from "#/lib/server/routes/messages.js";
import notifications from "#/lib/server/routes/notifications.js";
import orderInvoices from "#/lib/server/routes/order-invoices.js";
import orderMilestones from "#/lib/server/routes/order-milestones.js";
import orders from "#/lib/server/routes/orders.js";
import organizationReviews from "#/lib/server/routes/organization-review.js";
import organizations from "#/lib/server/routes/organizations.js";
import payments from "#/lib/server/routes/payments.js";
import preferences from "#/lib/server/routes/preferences.js";
import realtimekit from "#/lib/server/routes/realtimekit.js";
import resources from "#/lib/server/routes/resources.js";
import servicePlans from "#/lib/server/routes/service-plans.js";
import serviceReviews from "#/lib/server/routes/service-reviews.js";
import services from "#/lib/server/routes/services.js";
import users from "#/lib/server/routes/users.js";

// Initialize Hono Application
const app = new Hono<{ Bindings: Env }>();

function rejectBody(c: Context) {
  return c.json({ message: "This request is too large." }, 413);
}

// Reject oversized bodies before anything parses them. Uploads allow for the multipart envelope around a 50 MB file.
app.use("/assets", bodyLimit({ maxSize: 51 * 1024 * 1024, onError: rejectBody }));
app.use(async (c, next) => {
  if (c.req.path === "/assets") return next();
  return bodyLimit({ maxSize: 2 * 1024 * 1024, onError: rejectBody })(c, next);
});

// Resolve the Better Auth session once for every embedded API request.
app.use(createSessionMiddleware());

// Setup Error Handling
app.onError(handleError);
app.notFound((c) => c.json({ message: "Not found." }, 404));

// Setup App Integrations
app.use(async (c, next) => {
  const database = createDatabase(c.env.DATABASE);
  const bucket = createBucketClient(c);
  const notification = createNotificationClient(c);

  c.set("integrations", {
    database,
    bucket,
    notification,
  });

  await runWithDatabase(database, c.env.VECTORIZE, next);
});

// Setup Routes
app.route("/admin", admin);
app.route("/ai", ai);
app.route("/ai", aiChat);
app.route("/assets", assets);
app.route("/community", communityComments);
app.route("/community", communityProblems);
app.route("/community", communityTopics);
app.route("/community", community);
app.route("/dashboard", dashboard);
app.route("/realtimekit", realtimekit);
app.route("/market", market);
app.route("/messages", messages);
app.route("/notifications", notifications);
app.route("/orders", orderInvoices);
app.route("/orders", orderMilestones);
app.route("/orders", orders);
app.route("/organization", organizationReviews);
app.route("/organization", organizations);
app.route("/payments", payments);
app.route("/preferences", preferences);
app.route("/resources", resources);
app.route("/service", servicePlans);
app.route("/service", serviceReviews);
app.route("/service", services);
app.route("/user", users);

// Cloudflare Exports
export { Messenger } from "#/lib/server/integrations/cloudflare/messenger.js";
export { Synchronizer } from "#/lib/server/integrations/cloudflare/synchronizer.js";

export default app;
