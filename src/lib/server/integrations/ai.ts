import { createOpenRouter } from "@openrouter/ai-sdk-provider";

import {
  OPENROUTER_API_KEY,
  OPENROUTER_MODEL,
  OPENROUTER_REFERER,
  OPENROUTER_TITLE,
} from "#/lib/server/environment.js";

export const attributionHeaders = {
  "HTTP-Referer": OPENROUTER_REFERER,
  "X-OpenRouter-Title": OPENROUTER_TITLE,
};

const openrouter = createOpenRouter({
  apiKey: OPENROUTER_API_KEY,
  headers: attributionHeaders,
});

/** The model with a time and length limit, so one request can neither hang nor spend without bound. */
export function generationOptions(timeout = 60_000) {
  return {
    model: openrouter(OPENROUTER_MODEL),
    abortSignal: AbortSignal.timeout(timeout),
    maxOutputTokens: 8000,
  };
}
