import type { UIMessage as Message } from "ai";
import z from "zod";

import type { BackendRequests } from "#/lib/client/request";
import type { ResourceGrant } from "#/lib/client/schema";

export default function createAiClient(requests: BackendRequests) {
  return {
    enhanceProblemStatement: async (content: string, title?: string, budget?: number): Promise<string> => {
      const response = await requests.post("/ai/enhance-problem", {
        content,
        title,
        budget,
      });
      return z
        .object({
          result: z.string(),
        })
        .parse(response).result;
    },

    // Chat

    generateSuggestions: async (messages: Message[]): Promise<string[]> => {
      const response = await requests.post(`/ai/chat/suggest`, {
        messages,
      });
      return z
        .object({
          suggestions: z.string().array(),
        })
        .parse(response).suggestions;
    },

    generateProblemStatementSummary: async (messages: Message[]): Promise<string> => {
      const response = await requests.post(`/ai/chat/generate-summary`, {
        messages,
      });
      return z
        .object({
          summary: z.string(),
        })
        .parse(response).summary;
    },

    getGrantSuitability: async (grant: ResourceGrant) => {
      const response = await requests.post("/ai/grant/suitability", {
        grant: { id: grant.id },
      });
      return z
        .object({
          result: z.object({ result: z.string(), similarityScore: z.number() }),
        })
        .parse(response).result;
    },
  };
}
