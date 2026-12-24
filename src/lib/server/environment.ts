// `alchemy.run.ts` binds every value to the Worker. Tests import this file without them.

// Better Auth
/** The app's own URLs. The first one is the canonical one. */
export const BETTER_AUTH_URLS = (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").split(",");
export const BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET as string;

// Cloudflare
export const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID as string;
export const CLOUDFLARE_APP_TOKEN = process.env.CLOUDFLARE_APP_TOKEN as string;

// Cloudflare Turnstile
export const TURNSTILE_SECRET_KEY = process.env.TURNSTILE_SECRET_KEY as string;
export const TURNSTILE_SITE_KEY = process.env.TURNSTILE_SITE_KEY as string;

// Cloudflare RealtimeKit
export const REALTIMEKIT_APP_ID = process.env.REALTIMEKIT_APP_ID as string;
export const REALTIMEKIT_PRESET_NAME = "member";

// OpenRouter
export const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY as string;
export const OPENROUTER_EMBEDDING_DIMENSIONS = Number(process.env.OPENROUTER_EMBEDDING_DIMENSIONS);
export const OPENROUTER_EMBEDDING_MODEL = process.env.OPENROUTER_EMBEDDING_MODEL as string;
export const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL as string;
export const OPENROUTER_REFERER = process.env.OPENROUTER_REFERER as string;
export const OPENROUTER_TITLE = process.env.OPENROUTER_TITLE as string;

// Email Sending
export const EMAIL_FROM_ADDRESS = process.env.EMAIL_FROM_ADDRESS as string;
export const EMAIL_FROM_NAME = process.env.EMAIL_FROM_NAME as string;
