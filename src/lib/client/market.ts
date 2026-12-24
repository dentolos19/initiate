import z from "zod";

import { type BackendRequests, toQuery } from "#/lib/client/request";
import { Service, serviceSchema } from "#/lib/client/schema";

export const comparisonSchema = z.object({
  summary: z.string(),
  categories: z
    .object({
      name: z.string(),
      description: z
        .string()
        .nullish()
        .transform((value) => value ?? ""),
      features: z
        .object({
          name: z.string(),
          description: z.string().nullish(),
          values: z.string().array(),
        })
        .array(),
    })
    .array(),
  services: serviceSchema.array(),
});

export type Comparison = z.infer<typeof comparisonSchema>;

export default function createMarketClient(requests: BackendRequests) {
  return {
    curateServices: async (query: string): Promise<Service> => {
      const response = await requests.get(`/market/curate?${toQuery({ query })}`);
      return serviceSchema.parse(response);
    },

    compareServices: async (serviceIds: string[]): Promise<Comparison> => {
      const response = await requests.get(
        `/market/compare?${toQuery({
          ids: serviceIds.join(","),
        })}`,
      );
      return comparisonSchema.parse(response);
    },

    servicesByTag: async (tag: string, page = 1, limit = 10): Promise<Service[]> => {
      const response = await requests.get(`/market/tag/${tag}?${toQuery({ page, limit })}`);
      return serviceSchema.array().parse(response);
    },
  };
}
