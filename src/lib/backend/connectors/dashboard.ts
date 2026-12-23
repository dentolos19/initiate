import { z } from "zod";

import { BackendPrimitives } from "#/lib/backend/primitives";
import { sumSchema } from "#/lib/backend/schema";

// dashboard schemas
export const dashboardMetricsSchema = z.object({
  averageOrder: sumSchema.array(),
  orders: z.number(),
  revenue: sumSchema.array(),
  totalRevenue: sumSchema.array(),
});

export const dashboardChartDataSchema = z.object({
  dates: z.string().array(),
  series: z.object({ amounts: z.number().array(), currency: z.string() }).array(),
});

export const dashboardServiceSchema = z.object({
  id: z.string(),
  name: z.string(),
  sales: z.number(),
  revenue: sumSchema.array(),
});

export const dashboardTransactionSchema = z.object({
  id: z.string(),
  date: z.string(),
  customer: z.string(),
  service: z.string(),
  plan: z.string(),
  amount: sumSchema.array(),
  status: z.string(),
});

export type DashboardMetrics = z.infer<typeof dashboardMetricsSchema>;
export type DashboardChartData = z.infer<typeof dashboardChartDataSchema>;
export type DashboardService = z.infer<typeof dashboardServiceSchema>;
export type DashboardTransaction = z.infer<typeof dashboardTransactionSchema>;
export const dashboardInsightsSchema = z.object({
  insights: z.string(),
  dataAnalyzed: z.object({
    // In whole units of the currency, not cents.
    revenueByCurrency: z.object({ amount: z.number(), currency: z.string() }).array(),
    totalTransactions: z.number(),
    servicesAnalyzed: z.number(),
    businessStage: z.string(),
  }),
});

export type DashboardInsights = z.infer<typeof dashboardInsightsSchema>;

export default function mapConnectors_dashboard(primitives: BackendPrimitives) {
  return {
    getMetrics: async (days: number): Promise<DashboardMetrics> => {
      const response = await primitives.get(`/dashboard/metrics?days=${days}`);
      return dashboardMetricsSchema.parse(response);
    },

    getRevenueChart: async (days: number): Promise<DashboardChartData> => {
      const response = await primitives.get(`/dashboard/charts/revenue?days=${days}`);
      return dashboardChartDataSchema.parse(response);
    },

    getTopServices: async (): Promise<DashboardService[]> => {
      const response = await primitives.get("/dashboard/services/top");
      return z.array(dashboardServiceSchema).parse(response);
    },

    getRecentTransactions: async (): Promise<DashboardTransaction[]> => {
      const response = await primitives.get("/dashboard/transactions/recent");
      return z.array(dashboardTransactionSchema).parse(response);
    },

    getInsights: async (): Promise<DashboardInsights> => {
      const response = await primitives.get("/dashboard/insights");
      return dashboardInsightsSchema.parse(response);
    },
  };
}
