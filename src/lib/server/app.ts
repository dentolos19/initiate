import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

import { createDatabase, runWithDatabase } from "#/lib/database/database.server";
// Routes
import { createBucketClient } from "#/lib/server/integrations/bucket";
import { createNotificationClient } from "#/lib/server/integrations/notification";
import { createSessionMiddleware, handleError } from "#/lib/server/middlewares";
import admin from "#/lib/server/routes/admin";
import ai from "#/lib/server/routes/ai";
import aiChat from "#/lib/server/routes/ai-chat";
import assets from "#/lib/server/routes/assets";
import community from "#/lib/server/routes/community";
import communityComments from "#/lib/server/routes/community-comments";
import communityProblems from "#/lib/server/routes/community-problems";
import communityTopics from "#/lib/server/routes/community-topics";
import dashboard from "#/lib/server/routes/dashboard";
import market from "#/lib/server/routes/market";
import messages from "#/lib/server/routes/messages";
import notifications from "#/lib/server/routes/notifications";
import orderInvoices from "#/lib/server/routes/order-invoices";
import orderMilestones from "#/lib/server/routes/order-milestones";
import orders from "#/lib/server/routes/orders";
import organizationReviews from "#/lib/server/routes/organization-reviews";
import organizations from "#/lib/server/routes/organizations";
import payments from "#/lib/server/routes/payments";
import preferences from "#/lib/server/routes/preferences";
import realtimekit from "#/lib/server/routes/realtimekit";
import resources from "#/lib/server/routes/resources";
import servicePlans from "#/lib/server/routes/service-plans";
import serviceReviews from "#/lib/server/routes/service-reviews";
import services from "#/lib/server/routes/services";
import users from "#/lib/server/routes/users";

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
export { Messenger } from "#/lib/server/integrations/cloudflare/messenger";
export { Synchronizer } from "#/lib/server/integrations/cloudflare/synchronizer";

export default app;
