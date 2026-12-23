import { generateText } from "ai";
import { and, eq, gte } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { z } from "zod";

import { publicOrganization, serviceCountExtras } from "#/lib/database/query-fragments.js";
import { order } from "#/lib/database/schema.js";
import { logError } from "#/lib/http.server.js";
import { sumByCurrency } from "#/lib/money.js";
import { generationOptions } from "#/lib/server/integrations/ai.js";
import { database } from "#/lib/server/integrations/database.js";
import { checkMembership, getOrganization, getUser } from "#/lib/server/lib/utils.js";
import { createLimitMiddleware } from "#/lib/server/middlewares.js";
import { getOrderTitle } from "#/lib/utils.js";

const dashboard = new Hono();

const DAY = 24 * 60 * 60 * 1000;
const toDate = (date: Date) => date.toISOString().slice(0, 10);

/** The start of the first day in the period that `days` asks for, today included. */
function getSince(c: Context) {
  const days = z.coerce.number().int().min(1).max(365).catch(7).parse(c.req.query("days"));
  return new Date(Date.parse(toDate(new Date())) - (days - 1) * DAY);
}

//  core financial metrics
dashboard.get("/metrics", async (c) => {
  const user = await getUser(c);
  if (!user) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const organization = await getOrganization(c);
  if (!organization || !(await checkMembership(user.id, organization.id))) {
    return c.json({ message: "Organization membership required." }, 403);
  }

  const whereClause = { order: { organizationId: organization.id } };

  try {
    const since = getSince(c);
    const [paidInvoices, orders] = await Promise.all([
      database.query.orderInvoice.findMany({
        columns: { amount: true, currency: true, orderId: true, paidAt: true },
        where: { ...whereClause, status: "paid" },
      }),
      database.$count(order, and(eq(order.organizationId, organization.id), gte(order.createdAt, since))),
    ]);

    const recent = paidInvoices.filter((invoice) => invoice.paidAt && invoice.paidAt >= since);
    const revenue = sumByCurrency(recent);
    const averageOrder = revenue.map(({ amount, currency }) => {
      const matches = recent.filter((invoice) => invoice.currency === currency);
      const paidOrders = new Set(matches.map((invoice) => invoice.orderId));
      return { amount: Math.round(amount / paidOrders.size), currency };
    });

    return c.json({ averageOrder, orders, revenue, totalRevenue: sumByCurrency(paidInvoices) });
  } catch (error) {
    logError("dashboard_metrics_failed", error);
    return c.json({ message: "Failed to fetch metrics" }, 500);
  }
});

//  revenue chart data
dashboard.get("/charts/revenue", async (c) => {
  const user = await getUser(c);
  if (!user) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const organization = await getOrganization(c);
  if (!organization || !(await checkMembership(user.id, organization.id))) {
    return c.json({ message: "Organization membership required." }, 403);
  }

  const whereClause = { order: { organizationId: organization.id } };

  try {
    const since = getSince(c);
    const invoices = await database.query.orderInvoice.findMany({
      columns: { amount: true, currency: true, paidAt: true },
      where: { ...whereClause, paidAt: { gte: since }, status: "paid" },
    });

    // Days without a payment count too, so the chart shows quiet days instead of skipping them.
    const dates: string[] = [];
    for (let time = since.getTime(); time <= Date.now(); time += DAY) dates.push(toDate(new Date(time)));

    const series = sumByCurrency(invoices).map(({ currency }) => ({
      amounts: dates.map((date) =>
        invoices
          .filter((invoice) => invoice.currency === currency && invoice.paidAt && toDate(invoice.paidAt) === date)
          .reduce((sum, invoice) => sum + invoice.amount, 0),
      ),
      currency,
    }));

    return c.json({ dates, series });
  } catch (error) {
    logError("revenue_chart_failed", error);
    return c.json({ message: "Failed to fetch revenue data" }, 500);
  }
});

//  user signups chart data last 7 days
dashboard.get("/charts/signups", async (c) => {
  const user = await getUser(c);

  if (!user) {
    return c.json({ message: "Unauthorized." }, 401);
  }
  if (user.type !== "admin") {
    return c.json({ message: "Admin access required." }, 403);
  }

  try {
    //  7 days of user signups
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const users = await database.query.user.findMany({
      where: {
        createdAt: {
          gte: sevenDaysAgo,
        },
      },
      columns: {
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const dailySignups: { [key: string]: number } = {};

    users.forEach((user) => {
      const date = user.createdAt.toISOString().split("T")[0];
      dailySignups[date] = (dailySignups[date] || 0) + 1;
    });

    const chartData = Object.entries(dailySignups).map(([date, count], index) => ({
      day: index + 1,
      signups: count,
      date: date,
    }));

    return c.json(chartData);
  } catch (error) {
    logError("signups_chart_failed", error);
    return c.json({ message: "Failed to fetch signup data" }, 500);
  }
});

//  top-selling services
dashboard.get("/services/top", async (c) => {
  const user = await getUser(c);
  if (!user) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const organization = await getOrganization(c);
  if (!organization || !(await checkMembership(user.id, organization.id))) {
    return c.json({ message: "Organization membership required." }, 403);
  }

  const whereClause = { organizationId: organization.id };

  try {
    //  services with order counts and revenue
    const topServices = await database.query.service.findMany({
      where: whereClause,
      extras: serviceCountExtras,
      with: {
        orders: {
          with: {
            invoices: {
              where: {
                status: "paid",
              },
              columns: {
                amount: true,
                currency: true,
              },
            },
          },
        },
      },
    });

    // calculate revenue per service
    const servicesWithRevenue = topServices.map((service) => ({
      id: service.id,
      name: service.name,
      revenue: sumByCurrency(service.orders.flatMap((order) => order.invoices)),
      sales: service.ordersCount,
    }));

    // sort by revenue
    servicesWithRevenue.sort((a, b) => (b.revenue[0]?.amount ?? 0) - (a.revenue[0]?.amount ?? 0) || b.sales - a.sales);

    return c.json(servicesWithRevenue.slice(0, 10));
  } catch (error) {
    logError("top_services_failed", error);
    return c.json({ message: "Failed to fetch top services" }, 500);
  }
});

// get recent transactions
dashboard.get("/transactions/recent", async (c) => {
  const user = await getUser(c);
  if (!user) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const organization = await getOrganization(c);
  if (!organization || !(await checkMembership(user.id, organization.id))) {
    return c.json({ message: "Organization membership required." }, 403);
  }

  const whereClause = { organizationId: organization.id };

  try {
    const recentOrders = await database.query.order.findMany({
      where: whereClause,
      with: {
        user: {
          columns: {
            firstName: true,
            lastName: true,
          },
        },
        service: {
          columns: {
            name: true,
          },
        },
        plan: {
          columns: {
            name: true,
          },
        },
        invoices: {
          columns: {
            amount: true,
            currency: true,
            status: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      limit: 10,
    });

    const formattedOrders = recentOrders.map((order) => {
      return {
        id: order.id,
        date: order.createdAt.toISOString(),
        customer: order.user ? `${order.user.firstName} ${order.user.lastName ?? ""}`.trim() : "Unknown",
        service: getOrderTitle(order),
        plan: order.plan?.name || "Custom",
        amount: sumByCurrency(order.invoices.filter((invoice) => invoice.status !== "void")),
        status: order.status,
      };
    });

    return c.json(formattedOrders);
  } catch (error) {
    logError("recent_transactions_failed", error);
    return c.json({ message: "Failed to fetch recent transactions" }, 500);
  }
});

//  comprehensive insights for AI analysis
dashboard.get("/insights", createLimitMiddleware("AI_LIMIT"), async (c) => {
  const user = await getUser(c);
  if (!user) {
    return c.json({ message: "Unauthorized." }, 401);
  }

  const organization = await getOrganization(c);
  if (!organization || !(await checkMembership(user.id, organization.id))) {
    return c.json({ message: "Organization membership required." }, 403);
  }

  const whereClause = { order: { organizationId: organization.id } };

  try {
    //  comprehensive dashboard data for AI analysis
    const [metrics, services, recentOrders, monthlyRevenue] = await Promise.all([
      // basic metrics
      (async () => {
        const paidInvoices = await database.query.orderInvoice.findMany({
          where: { ...whereClause, status: "paid" },
          columns: { amount: true, currency: true, paidAt: true },
        });
        const totalRevenue = sumByCurrency(paidInvoices);
        const totalTransactions = await database.$count(order, eq(order.organizationId, organization.id));
        return { totalRevenue, totalTransactions };
      })(),

      // service performance
      database.query.service.findMany({
        where: { organizationId: organization.id },
        extras: serviceCountExtras,
        with: {
          orders: {
            with: {
              invoices: { where: { status: "paid" }, columns: { amount: true, currency: true } },
            },
          },
        },
        limit: 10,
      }),

      // recent activity
      database.query.order.findMany({
        where: { organizationId: organization.id },
        with: { service: { columns: { name: true } } },
        orderBy: { createdAt: "desc" },
        limit: 20,
      }),

      // monthly trend data
      (async () => {
        const lastMonth = new Date();
        lastMonth.setMonth(lastMonth.getMonth() - 1);

        const lastMonthInvoices = await database.query.orderInvoice.findMany({
          where: {
            ...whereClause,
            status: "paid",
            paidAt: { gte: lastMonth },
          },
          columns: { amount: true, currency: true, paidAt: true },
        });

        return sumByCurrency(lastMonthInvoices);
      })(),
    ]);

    const formatMajor = (sums: { amount: number; currency: string }[]) =>
      sums.map(({ amount, currency }) => ({ amount: amount / 100, currency }));
    const largestRevenueMajor = Math.max(0, ...metrics.totalRevenue.map((sum) => sum.amount / 100));

    // data for analysis — keep currencies apart so different currencies are never summed together
    const dashboardData = {
      totalRevenueByCurrency: formatMajor(metrics.totalRevenue),
      totalTransactions: metrics.totalTransactions,
      monthlyRevenueByCurrency: formatMajor(monthlyRevenue),
      servicesCount: services.length,
      topServices: services
        .map((service) => {
          const revenue = sumByCurrency(service.orders.flatMap((order) => order.invoices));
          return {
            name: service.name,
            orders: service.ordersCount,
            revenueByCurrency: formatMajor(revenue),
          };
        })
        .sort(
          (a, b) =>
            Math.max(0, ...b.revenueByCurrency.map((item) => item.amount)) -
              Math.max(0, ...a.revenueByCurrency.map((item) => item.amount)) || b.orders - a.orders,
        )
        .slice(0, 5),
      recentActivity: recentOrders.slice(0, 10).map((order) => ({
        service: getOrderTitle(order),
        status: order.status,
        date: order.createdAt.toISOString().split("T")[0],
      })),
      businessStage:
        largestRevenueMajor === 0
          ? "startup"
          : largestRevenueMajor < 1000
            ? "early"
            : largestRevenueMajor < 10000
              ? "growth"
              : "established",
    };

    //  insights
    const orgs = await database.query.organization.findFirst({
      ...publicOrganization,
      where: { id: organization.id },
    });

    const result = await generateText({
      ...generationOptions(),
      prompt: `
    You are an expert business growth consultant analyzing a ${dashboardData.businessStage}-stage startup's performance metrics. Your goal is to provide actionable, data-driven insights that will directly impact their bottom line.
    And this is the genral company data for contrext ${JSON.stringify(orgs)}

    **Company Performance Data:**
    ${JSON.stringify(dashboardData, null, 2)}

    **Context:**
    - Business Stage: ${dashboardData.businessStage} (startup = $0 revenue, early = <$1k, growth = <$10k, established = $10k+)
    - Never add amounts in different currencies together.
    - Time Period: Last 30 days of operation
    - Current Date: ${new Date().toISOString().split("T")[0]}

    **Your Analysis Should Include:**

    **1. Key Observations** (2-3 bullet points)
    - identify the most significant patterns or anomalies in their data
    - highlight what's working well and what needs immediate attention
    - compare their metrics to typical ${dashboardData.businessStage}-stage benchmarks

    **2. Growth Actions** (2-3 specific strategies)
    Based on their current metrics, provide concrete steps such as:
    - if low revenue: Customer acquisition tactics (e.g., "Launch a 14-day free trial for ${dashboardData.topServices[0]?.name || "your top service"}")
    - if good revenue but few transactions: Upselling strategies
    - if many transactions but low AOV: Pricing optimization suggestions
    - service-specific recommendations based on their top performers

    **3. Actionable Steps** (1-2 some not too complex things that can be done)
    - prioritize based on potential impact and ease of implementation
    - be specific enough that they can assign these to team members
    - include metrics to track success (e.g., "Aim for 5 new signups by Friday")

    **Important Guidelines:**
    - use their actual service names when making recommendations
    - ensure that u look through their description and understand what their service does like how it provdes value
    - if they have $0 revenue, focus entirely on validation and first customer acquisition
    - if they have traction (${dashboardData.totalTransactions} transactions), focus on optimization and scaling
    - avoid generic advice - make it specific to their data (${JSON.stringify(orgs)})
    - keep language encouraging but realistic
    - total response should be 3-4 concise paragraphs with clear formatting
    - use **bold** for section headers and key metrics
    - don't use generic advice - make it specific to their data


    **Tone:** Professional yet approachable, like a trusted advisor who understands startups
  `,
    });

    return c.json({
      insights: result.text,
      dataAnalyzed: {
        revenueByCurrency: formatMajor(metrics.totalRevenue),
        totalTransactions: dashboardData.totalTransactions,
        servicesAnalyzed: dashboardData.servicesCount,
        businessStage: dashboardData.businessStage,
      },
    });
  } catch (error) {
    logError("dashboard_insights_failed", error);
    return c.json({ message: "Failed to generate insights" }, 500);
  }
});

export default dashboard;
