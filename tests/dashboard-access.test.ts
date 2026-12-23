import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Hono } from "hono";
import { Miniflare } from "miniflare";

import { type AppDatabase, createDatabase, runWithDatabase } from "#/lib/database/database.server";
import dashboard from "#/lib/server/routes/dashboard";

const miniflare = new Miniflare({
  workers: [
    {
      config: {
        name: "dashboard-access-test",
        compatibilityDate: "2026-10-01",
        manifest: {
          mainModule: "index.js",
          modules: { "index.js": { type: "esm", contents: "export default { fetch: () => new Response('ok') }" } },
        },
        env: { DATABASE: { type: "d1", id: "dashboard-access-test" } },
      },
    },
  ],
});
let bindings: Env;
let database: AppDatabase;
const app = new Hono<{ Bindings: Env }>();
app.use("*", async (context, next) => {
  context.set("auth", {
    userId: context.req.header("X-Test-User") ?? null,
    orgId: context.req.header("X-Test-Org") ?? null,
  });
  await next();
});
app.route("/dashboard", dashboard);

function request(userId: string | null, organizationId: string | null, path: string) {
  const headers = new Headers();
  if (userId) headers.set("X-Test-User", userId);
  if (organizationId) headers.set("X-Test-Org", organizationId);
  return runWithDatabase(database, undefined, () => app.request(path, { headers }, bindings));
}

beforeAll(async () => {
  bindings = await miniflare.getBindings<Env>();
  database = createDatabase(bindings.DATABASE);
  const migrations = join(import.meta.dir, "../migrations");
  for (const name of readdirSync(migrations).sort()) {
    const sql = readFileSync(join(migrations, name, "migration.sql"), "utf8");
    for (const statement of sql.split("--> statement-breakpoint")) {
      if (statement.trim()) await bindings.DATABASE.prepare(statement).run();
    }
  }
  await bindings.DATABASE.prepare(
    "INSERT INTO users (id, firstName, type) VALUES ('member', 'Member', 'user'), ('stranger', 'Stranger', 'user'), ('admin', 'Admin', 'admin')",
  ).run();
  await bindings.DATABASE.prepare("INSERT INTO organizations (id, name) VALUES ('org', 'Organization')").run();
  await bindings.DATABASE.prepare(
    "INSERT INTO auth_members (id, organizationId, userId) VALUES ('membership', 'org', 'member')",
  ).run();
});
afterAll(async () => miniflare.dispose());

describe("dashboard access", () => {
  test("never falls back to global financial data without organization membership", async () => {
    for (const path of [
      "/dashboard/metrics",
      "/dashboard/charts/revenue",
      "/dashboard/services/top",
      "/dashboard/transactions/recent",
      "/dashboard/insights",
    ]) {
      expect((await request(null, "org", path)).status).toBe(401);
      expect((await request("member", null, path)).status).toBe(403);
      expect((await request("stranger", "org", path)).status).toBe(403);
    }
  });

  test("allows members to see their organization and reserves global signups for admins", async () => {
    for (const path of [
      "/dashboard/metrics",
      "/dashboard/charts/revenue",
      "/dashboard/services/top",
      "/dashboard/transactions/recent",
    ]) {
      expect((await request("member", "org", path)).status).toBe(200);
    }
    expect((await request("member", "org", "/dashboard/charts/signups")).status).toBe(403);
    expect((await request("admin", null, "/dashboard/charts/signups")).status).toBe(200);
  });

  test("counts revenue from orders that came from a proposal", async () => {
    await bindings.DATABASE.batch(
      [
        "INSERT INTO service_orders (id, userId, organizationId, name, status) VALUES ('proposed', 'stranger', 'org', 'Faster Checkout', 'confirmed')",
        `INSERT INTO service_invoices (id, orderId, paymentAccountId, customerReference, reference, amount, currency, status, paidAt) VALUES ('paid', 'proposed', 'acct', 'customer', 'reference', 240000, 'sgd', 'paid', ${Date.now()})`,
      ].map((statement) => bindings.DATABASE.prepare(statement)),
    );
    expect(await (await request("member", "org", "/dashboard/metrics")).json()).toMatchObject({
      orders: 1,
      totalRevenue: [{ amount: 240000, currency: "sgd" }],
    });
    expect(await (await request("member", "org", "/dashboard/transactions/recent")).json()).toMatchObject([
      { amount: [{ amount: 240000, currency: "sgd" }], service: "Faster Checkout" },
    ]);
  });

  test("answers for the period it is asked for and keeps currencies apart", async () => {
    const day = 24 * 60 * 60 * 1000;
    await bindings.DATABASE.batch(
      [
        `INSERT INTO service_orders (id, userId, organizationId, name, status, createdAt) VALUES ('older', 'stranger', 'org', 'Older', 'completed', ${Date.now() - 20 * day})`,
        `INSERT INTO service_invoices (id, orderId, paymentAccountId, customerReference, reference, amount, currency, status, paidAt) VALUES ('older', 'older', 'acct', 'customer', 'older', 5000, 'usd', 'paid', ${Date.now() - 20 * day})`,
      ].map((statement) => bindings.DATABASE.prepare(statement)),
    );
    const week = { orders: 1, revenue: [{ amount: 240000, currency: "sgd" }] };
    expect(await (await request("member", "org", "/dashboard/metrics?days=7")).json()).toMatchObject(week);
    expect(await (await request("member", "org", "/dashboard/metrics?days=none")).json()).toMatchObject(week);
    expect(await (await request("member", "org", "/dashboard/metrics?days=30")).json()).toMatchObject({
      averageOrder: [
        { amount: 240000, currency: "sgd" },
        { amount: 5000, currency: "usd" },
      ],
      orders: 2,
      revenue: [
        { amount: 240000, currency: "sgd" },
        { amount: 5000, currency: "usd" },
      ],
    });

    const chart = (await (await request("member", "org", "/dashboard/charts/revenue?days=30")).json()) as {
      dates: string[];
      series: { amounts: number[]; currency: string }[];
    };
    expect(chart.dates).toHaveLength(30);
    expect(chart.series.map((series) => series.currency)).toEqual(["sgd", "usd"]);
    expect(chart.series[0].amounts.at(-1)).toBe(240000);
    expect(chart.series[1].amounts.at(-21)).toBe(5000);
  });

  test("uses the description when an older proposal order has the default name", async () => {
    await bindings.DATABASE.prepare(
      `INSERT INTO service_orders (id, userId, organizationId, name, description, status, createdAt) VALUES ('legacy-prop', 'stranger', 'org', 'Order', 'Checkout speed fix', 'proposed', ${Date.now()})`,
    ).run();
    const recent = (await (await request("member", "org", "/dashboard/transactions/recent")).json()) as {
      id: string;
      service: string;
    }[];
    expect(recent.find((item) => item.id === "legacy-prop")?.service).toBe("Checkout speed fix");
  });
});
