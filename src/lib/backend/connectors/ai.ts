import type { UIMessage as Message } from "ai";
import z from "zod";

import { BackendPrimitives } from "#/lib/backend/primitives";
import { ResourceGrant } from "#/lib/backend/schema";

export default function mapConnectors(primitives: BackendPrimitives) {
  return {
    enhanceProblemStatement: async (content: string, title?: string, budget?: number): Promise<string> => {
      const response = await primitives.post("/ai/enhance-problem", {
        content: content,
        title: title,
        budget: budget,
      });
      return z
        .object({
          result: z.string(),
        })
        .parse(response).result;
    },

    // Chat

    generateSuggestions: async (messages: Message[]): Promise<string[]> => {
      const response = await primitives.post(`/ai/chat/suggest`, {
        messages: messages,
      });
      return z
        .object({
          suggestions: z.string().array(),
        })
        .parse(response).suggestions;
    },

    generateProblemStatementSummary: async (messages: Message[]): Promise<string> => {
      const response = await primitives.post(`/ai/chat/generate-summary`, {
        messages: messages,
      });
      return z
        .object({
          summary: z.string(),
        })
        .parse(response).summary;
    },

    getGrantSuitability: async (grant: ResourceGrant) => {
      const response = await primitives.post("/ai/grant/suitability", {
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
