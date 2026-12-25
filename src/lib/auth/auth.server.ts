import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { captcha, organization } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { createDatabase } from "#/lib/database/database.server";
import * as schema from "#/lib/database/schema";
import { BETTER_AUTH_SECRET, BETTER_AUTH_URLS, TURNSTILE_SECRET_KEY } from "#/lib/server/environment";

export function createAuth(connection: D1Database) {
  const database = createDatabase(connection);

  return betterAuth({
    appName: "Initiate",
    baseURL: BETTER_AUTH_URLS[0],
    secret: BETTER_AUTH_SECRET,
    trustedOrigins: BETTER_AUTH_URLS,
    database: drizzleAdapter(database, {
      provider: "sqlite",
      schema,
    }),
    advanced: {
      cookiePrefix: "initiate",
      cookies: { session_token: { name: "initiate.sessionToken" } },
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
    emailAndPassword: {
      enabled: true,
    },
    user: {
      modelName: "user",
      fields: {
        name: "firstName",
        email: "email",
        emailVerified: "emailVerified",
        image: "imageUrl",
      },
      additionalFields: {
        lastName: {
          type: "string",
          required: false,
        },
      },
    },
    session: {
      modelName: "authSession",
    },
    account: {
      modelName: "authAccount",
    },
    verification: {
      modelName: "authVerification",
    },
    plugins: [
      captcha({
        endpoints: ["/sign-in/email", "/sign-up/email"],
        provider: "cloudflare-turnstile",
        secretKey: TURNSTILE_SECRET_KEY,
      }),
      organization({
        schema: {
          organization: {
            modelName: "organization",
            fields: {
              logo: "imageUrl",
              metadata: "authMetadata",
            },
          },
          member: {
            modelName: "authMember",
          },
          invitation: {
            modelName: "authInvitation",
          },
        },
      }),
      tanstackStartCookies(),
    ],
  });
}

export type AppAuth = ReturnType<typeof createAuth>;
