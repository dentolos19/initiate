import "dotenv/config";

export const ENVIRONMENT = process.env.NODE_ENV === "production" ? "production" : "development";
export const PLATFORM_URL = ENVIRONMENT === "production" ? "https://initiate.dennise.me" : "http://localhost:3000";

// Better Auth
export const BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET as string;
export const BETTER_AUTH_URLS = (
  process.env.BETTER_AUTH_URL ||
  (ENVIRONMENT === "production" ? "https://initiate.dennise.me,https://initiate.global" : PLATFORM_URL)
)
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);
export const BETTER_AUTH_URL = BETTER_AUTH_URLS[0] || PLATFORM_URL;

// Cloudflare
export const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID as string;
export const CLOUDFLARE_APP_TOKEN = process.env.CLOUDFLARE_APP_TOKEN as string;

// Cloudflare Turnstile
export const TURNSTILE_SECRET_KEY = process.env.TURNSTILE_SECRET_KEY as string;
export const TURNSTILE_SITE_KEY = process.env.TURNSTILE_SITE_KEY as string;

// Cloudflare RealtimeKit
export const REALTIMEKIT_APP_ID = process.env.REALTIMEKIT_APP_ID as string;
export const REALTIMEKIT_PRESET_NAME = "group_call_host";

// OpenRouter
export const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY as string;
export const OPENROUTER_EMBEDDING_DIMENSIONS = Number(process.env.OPENROUTER_EMBEDDING_DIMENSIONS || 768);
export const OPENROUTER_EMBEDDING_MODEL = process.env.OPENROUTER_EMBEDDING_MODEL || "openai/text-embedding-3-small";
export const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "openrouter/auto";
export const OPENROUTER_REFERER = process.env.OPENROUTER_REFERER || PLATFORM_URL;
export const OPENROUTER_TITLE = process.env.OPENROUTER_TITLE || "Initiate";

// Email Sending
export const EMAIL_FROM_ADDRESS = process.env.EMAIL_FROM_ADDRESS || "apps@dennise.me";
export const EMAIL_FROM_NAME =
  process.env.EMAIL_FROM_NAME || (ENVIRONMENT === "production" ? "Initiate" : "Initiate (Development)");
