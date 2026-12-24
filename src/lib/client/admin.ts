import z from "zod";

import type { BackendRequests } from "#/lib/client/request";

export const statisticsSchema = z.object({
  counts: z.object({
    users: z.number(),
    organizations: z.number(),
    services: z.number(),
  }),
});

export type Statistics = z.infer<typeof statisticsSchema>;

export default function createAdminClient(requests: BackendRequests) {
  return {
    getStatistics: async (): Promise<Statistics> => {
      const response = await requests.get("/admin/statistics");
      return statisticsSchema.parse(response);
    },

    synchronizePlatform: async (): Promise<void> => {
      await requests.post("/admin/synchronize");
    },
  };
}
