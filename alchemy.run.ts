import { existsSync } from "node:fs";

import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Infisical from "@alchemy.run/infisical";
import * as Alchemy from "alchemy";
import * as Secrets from "alchemy/Secrets";
import { Stack } from "alchemy/Stack";
import { passphraseEncryption } from "alchemy/State/PassphraseEncryption";
import * as Config from "effect/Config";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

import type { Messenger } from "./src/lib/server/integrations/cloudflare/messenger.ts";

const workerName = "initiate";
const productionStage = "production";
const infisicalProject = "initiate";
const domain = { name: "initiate.dennise.me", aliases: ["initiate.global"] };
const title = "Initiate";

/**
 * Derives every resource name from `workerName`: the app Worker, database, and bucket are `initiate`, and the index
 * `initiate-search`. Every other stage appends its own name, so `initiate` becomes `initiate-staging`. Names only allow
 * lowercase letters, digits, and hyphens, so `dev_dennise` becomes `dev-dennise`.
 */
const names = Effect.gen(function* () {
  const { stage } = yield* Stack;
  const suffix = stage === productionStage ? "" : `-${stage.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
  return (resource?: string) => `${workerName}${resource ? `-${resource}` : ""}${suffix}`;
});

const secret = (key: string) => Config.Redacted(key);

// Local development runs without Cloudflare credentials for the app; calls fail until they are set.
const optional = (key: string) => Config.Redacted(key).pipe(Config.withDefault(Redacted.make("")));

// Production data and the Worker (which holds Durable Object data) can never be replaced or deleted by a plan; only a
// reviewed change that drops this policy allows it. Other stages stay destroyable.
const protectProduction = Alchemy.RemovalPolicy.protect(Effect.map(Stack, ({ stage }) => stage === productionStage));

// Cloudflare's documented always-pass Turnstile keys, for local development and non-production stages.
const turnstileTestKeys = { secretKey: "1x0000000000000000000000000000000AA", siteKey: "1x00000000000000000000AA" };

export const Database = Effect.gen(function* () {
  const name = yield* names;
  return yield* Cloudflare.D1.Database("Database", { name: name(), migrations: "./migrations" }).pipe(
    protectProduction,
  );
});

export const Bucket = Effect.gen(function* () {
  const name = yield* names;
  return yield* Cloudflare.R2.Bucket("Bucket", { name: name() }).pipe(protectProduction);
});

export const SearchIndex = Effect.gen(function* () {
  const name = yield* names;
  const index = yield* Cloudflare.Vectorize.Index("SearchIndex", {
    name: name("search"),
    dimensions: 768,
    metric: "cosine",
  }).pipe(protectProduction);
  // No search filters on `aggregated` today. The index stays because it is deployed, and vectors upserted before a
  // metadata index exists are not in it.
  yield* Cloudflare.Vectorize.MetadataIndex("AggregatedMetadataIndex", {
    indexName: index.indexName,
    propertyName: "aggregated",
    indexType: "boolean",
  });
  return index;
});

/**
 * The Turnstile widget behind sign-up and sign-in. Production gets a managed widget for both custom domains, with its
 * keys flowing from the widget into the Worker. Local development and other stages use Cloudflare's always-pass test
 * keys, which work on any hostname, so they need no widget.
 */
export const Captcha = Effect.gen(function* () {
  const { stage } = yield* Stack;
  if (stage !== productionStage) return { ...turnstileTestKeys, secretKey: Redacted.make(turnstileTestKeys.secretKey) };
  const name = yield* names;
  const widget = yield* Cloudflare.Turnstile.Widget("Auth", {
    name: name(),
    domains: [domain.name, ...domain.aliases],
    mode: "managed",
  });
  return { secretKey: widget.secret, siteKey: widget.sitekey };
});

export const Queues = Effect.gen(function* () {
  const name = yield* names;
  return {
    notifications: yield* Cloudflare.Queues.Queue("Notifications", { name: name("notifications") }).pipe(
      protectProduction,
    ),
    notificationsDeadLetter: yield* Cloudflare.Queues.Queue("NotificationsDeadLetter", {
      name: name("notifications-dlq"),
    }).pipe(protectProduction),
  };
});

/**
 * The RealtimeKit app behind calls. Production owns it and its preset, and every other stage only looks it up, because
 * Cloudflare has no API to delete an app that a stage leaves behind. The Worker names the preset in `environment.ts`.
 * See decision 0009.
 */
export const Calls = Effect.gen(function* () {
  const { stage } = yield* Stack;
  if (stage !== productionStage) return Cloudflare.RealtimeKit.App.lookup({ name: workerName });
  const app = yield* Cloudflare.RealtimeKit.App("Calls", { name: workerName });
  yield* Cloudflare.RealtimeKit.Preset("Member", { appId: app.appId, name: "member" });
  return app;
});

export const App = Cloudflare.Website.Vite(
  "App",
  Effect.gen(function* () {
    const { stage } = yield* Stack;
    const name = yield* names;
    const queues = yield* Queues;
    const captcha = yield* Captcha;
    const calls = yield* Calls;
    const production = stage === productionStage;
    const development = process.env.ALCHEMY_DEV === "true";
    // The name on emails and OpenRouter requests, marked outside production so they are told apart.
    const displayName = production ? title : `${title} (${development ? "Development" : "Preview"})`;
    return {
      // Keep this name unused by any other live Worker, since deploying with `--adopt` would take it over. See
      // decision 0002.
      name: name(),
      main: "./src/server.ts",
      compatibility: { date: "2026-10-01", flags: ["nodejs_compat"] },
      // Production is served only on its custom domains; other stages use their workers.dev URL.
      domain: production ? domain : undefined,
      workersDev: !production,
      dev: { port: 3000 },
      observability: {
        enabled: true,
        logs: { enabled: true, invocationLogs: true },
        traces: { enabled: true },
        issues: { enabled: true },
      },
      env: {
        BETTER_AUTH_SECRET: secret("BETTER_AUTH_SECRET"),
        // Production keeps its custom domains, the first being the canonical one, and never resolves to
        // `workers.dev`. Every other stage uses the URL the Worker is served at, which is `workers.dev` when deployed
        // and the local server under `alchemy dev`.
        BETTER_AUTH_URL: production
          ? [domain.name, ...domain.aliases].map((hostname) => `https://${hostname}`).join(",")
          : Cloudflare.Worker.URL,
        // The app's own Cloudflare API token, never the deployment token. Deployed stages fail to plan without it; local
        // development runs without it and only calls fail. See decision 0003.
        CLOUDFLARE_APP_TOKEN: development ? optional("CLOUDFLARE_APP_TOKEN") : secret("CLOUDFLARE_APP_TOKEN"),
        CLOUDFLARE_ACCOUNT_ID: calls.accountId,
        REALTIMEKIT_APP_ID: calls.appId,
        EMAIL_FROM_ADDRESS: "app@dennise.me",
        EMAIL_FROM_NAME: displayName,
        OPENROUTER_API_KEY: secret("OPENROUTER_API_KEY"),
        OPENROUTER_EMBEDDING_DIMENSIONS: secret("OPENROUTER_EMBEDDING_DIMENSIONS"),
        OPENROUTER_EMBEDDING_MODEL: secret("OPENROUTER_EMBEDDING_MODEL"),
        OPENROUTER_MODEL: secret("OPENROUTER_MODEL"),
        OPENROUTER_REFERER: production ? `https://${domain.name}` : Cloudflare.Worker.URL,
        OPENROUTER_TITLE: displayName,
        TURNSTILE_SECRET_KEY: captcha.secretKey,
        TURNSTILE_SITE_KEY: captcha.siteKey,

        // Counts sign-in, sign-up, and password reset attempts per client IP. See decision 0006.
        AUTH_LIMIT: Cloudflare.RateLimit("AUTH_LIMIT", { namespaceId: 1100, simple: { limit: 10, period: 60 } }),
        // These cap what one signed-in user, or one guest IP, can spend: AI answers, searches (each embeds the query),
        // and uploads to the bucket.
        AI_LIMIT: Cloudflare.RateLimit("AI_LIMIT", { namespaceId: 1101, simple: { limit: 20, period: 60 } }),
        SEARCH_LIMIT: Cloudflare.RateLimit("SEARCH_LIMIT", { namespaceId: 1102, simple: { limit: 60, period: 60 } }),
        UPLOAD_LIMIT: Cloudflare.RateLimit("UPLOAD_LIMIT", { namespaceId: 1103, simple: { limit: 30, period: 60 } }),
        DATABASE: yield* Database,
        BUCKET: yield* Bucket,
        VECTORIZE: yield* SearchIndex,
        EMAIL: yield* Cloudflare.Email.SendEmail("Email"),
        NOTIFICATIONS: queues.notifications,
        MESSENGER: Cloudflare.DurableObject<Messenger>("Messenger", { className: "Messenger", storage: "sqlite" }),
        SYNCHRONIZER: Cloudflare.Workflow("Synchronizer", {
          workflowName: name("synchronizer"),
          className: "Synchronizer",
        }),
      },
    };
  }),
).pipe(protectProduction);

export type AppEnv = Cloudflare.InferEnv<typeof App>;

export default Alchemy.Stack(
  "Initiate",
  {
    providers: Cloudflare.providers(),
    // The app's secrets come from Infisical: `prod` for production and `dev` for every other stage. Outside production,
    // a local `.env` overrides the values it lists, and replaces Infisical for someone without access to it. The shell
    // comes first, so it only fills in what the sources lack, such as the deployment credentials.
    secrets: ({ stage }) => {
      const infisical = Infisical.Secrets({
        project: infisicalProject,
        environment: stage === productionStage ? "prod" : "dev",
      });
      if (stage === productionStage || !existsSync(".env")) return [Secrets.ProcessEnv(), infisical];
      const optional = infisical.layer.pipe(
        Layer.catch((error) =>
          ConfigProvider.layerAdd(
            Effect.logWarning(`${error instanceof Error ? error.message : String(error)} Using only \`.env\`.`).pipe(
              Effect.as(ConfigProvider.fromEnv({ env: {} })),
            ),
          ),
        ),
      );
      return [Secrets.ProcessEnv(), optional, Secrets.DotEnv()];
    },
    // `alchemy dev` keeps its state on this machine; deployed stages use the store that every project
    // shares, which the Denizen repository provisions, with secrets in state encrypted by `ALCHEMY_PASSWORD`.
    state:
      process.env.ALCHEMY_DEV === "true"
        ? Alchemy.localState()
        : Cloudflare.state({ workerName: "denizen-state", domain: "state.dennise.me" }).pipe(
            Layer.provide(Layer.orDie(passphraseEncryption({ passphrase: Config.Redacted("ALCHEMY_PASSWORD") }))),
          ),
  },
  Effect.gen(function* () {
    const app = yield* App;
    const queues = yield* Queues;
    yield* Cloudflare.Queues.Consumer("NotificationsConsumer", {
      queueId: queues.notifications.queueId,
      scriptName: app.workerName,
      deadLetterQueue: queues.notificationsDeadLetter.queueName,
      settings: { batchSize: 10, maxRetries: 3, maxWaitTimeMs: 5000 },
    });
    return { url: app.url };
  }),
);
