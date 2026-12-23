import { convertV4MiniflareOptions, Miniflare } from "miniflare";

import { createAuth } from "#/lib/auth/auth.server";

// The Better Auth CLI only reads the configuration, so an in-memory D1 database is enough.
const miniflare = new Miniflare(
  convertV4MiniflareOptions({
    compatibilityDate: "2026-10-01",
    d1Databases: { DATABASE: "better-auth" },
    modules: true,
    script: "export default { fetch() { return new Response(); } }",
  }),
);

export const auth = createAuth(await miniflare.getD1Database("DATABASE"));
