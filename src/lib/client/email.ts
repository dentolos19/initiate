import { z } from "zod";

import type { BackendRequests } from "#/lib/client/request";

// Email Preferences Schema
export const emailPreferencesSchema = z.object({
  newsletters: z.boolean(),
  reviewReceived: z.boolean(),
  reviewResponse: z.boolean(),
  promos: z.boolean(),
  newFeatures: z.boolean(),
  maintenance: z.boolean(),
  paymentConfirm: z.boolean(),
  serviceUpdates: z.boolean(),
});

export type EmailPreferences = z.infer<typeof emailPreferencesSchema>;

export default function createEmailClient(requests: BackendRequests) {
  return {
    // Email Preferences
    getEmailPreferences: async (): Promise<EmailPreferences> => {
      const response = await requests.get("/preferences");
      return emailPreferencesSchema.parse(response);
    },

    updateEmailPreferences: async (preferences: EmailPreferences): Promise<EmailPreferences> => {
      const response = await requests.patch("/preferences", preferences);
      return emailPreferencesSchema.parse(response);
    },
  };
}
