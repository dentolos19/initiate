import { existsSync } from "node:fs";

import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Infisical from "@alchemy.run/infisical";
import * as Alchemy from "alchemy";
import * as Secrets from "alchemy/Secrets";
import { Stack } from "alchemy/Stack";
import { passphraseEncryption } from "alchemy/State/PassphraseEncryption";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

import type { Messenger } from "./src/lib/server/integrations/cloudflare/messenger.ts";

const workerName = "initiate";
const productionStage = "production";
const infisicalProject = "initiate";
const domain = { name: "initiate.dennise.me", aliases: ["initiate.global"] };

/**
 * Derives every resource name from `workerName`: the app Worker is `initiate-app`, the index `initiate-search`, and
 * the database and bucket `initiate`. Production keeps the data resources deployed before Alchemy, so adopting them
 * keeps their data, and every other stage appends its own name, so `initiate-app` becomes `initiate-app-staging`.
 * Names only allow lowercase letters, digits, and hyphens, so `dev_dennise` becomes `dev-dennise`.
 */
const names = Effect.gen(function* () {
  const { stage } = yield* Stack;
  const suffix = stage === productionStage ? "" : `-${stage.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
  return (resource?: string) => `${workerName}${resource ? `-${resource}` : ""}${suffix}`;
});

const secret = (key: string) => Config.Redacted(key);

// Local development runs without Cloudflare credentials for the app; calls fail until they are set.
const optional = (key: string) => Config.Redacted(key).pipe(Config.withDefault(Redacted.make("")));

export const Database = Effect.gen(function* () {
  const name = yield* names;
  return yield* Cloudflare.D1.Database("Database", { name: name(), migrations: "./migrations" });
});

export const Bucket = Effect.gen(function* () {
  const name = yield* names;
  return yield* Cloudflare.R2.Bucket("Bucket", { name: name() });
});

export const SearchIndex = Effect.gen(function* () {
  const name = yield* names;
  return yield* Cloudflare.Vectorize.Index("SearchIndex", { name: name("search"), dimensions: 768, metric: "cosine" });
});

export const Queues = Effect.gen(function* () {
  const name = yield* names;
  return {
    notifications: yield* Cloudflare.Queues.Queue("Notifications", { name: name("notifications") }),
    notificationsDeadLetter: yield* Cloudflare.Queues.Queue("NotificationsDeadLetter", {
      name: name("notifications-dlq"),
    }),
  };
});

/**
 * RealtimeKit apps can be neither renamed nor deleted, so every deployed stage shares the one named after the
 * Worker, and destroying a stage only forgets it. Local development has no RealtimeKit emulation and reads the app
 * from its secrets instead, so it never needs Cloudflare credentials.
 */
export const Calls = Cloudflare.RealtimeKit.App("Calls", { name: workerName });

export const App = Cloudflare.Website.Vite(
  "App",
  Effect.gen(function* () {
    const { stage } = yield* Stack;
    const name = yield* names;
    const queues = yield* Queues;
    const production = stage === productionStage;
    const development = process.env.ALCHEMY_DEV === "true";
    const calls = development ? undefined : yield* Calls;
    return {
      // A new Worker that replaced the `initiate` Worker deployed before Alchemy. Keep this name unused by any other
      // live Worker, since the stack's adopt policy would take it over. See decision 0002.
      name: name("app"),
      main: "./src/server.ts",
      compatibility: { date: "2026-10-01", flags: ["nodejs_compat"] },
      // Production is served only on its custom domains; other stages use their workers.dev URL.
      domain: production ? domain : undefined,
      workersDev: !production,
      dev: { port: 3000 },
      observability: {
        logs: { enabled: true, invocationLogs: true },
        traces: { enabled: true },
        issues: { enabled: true },
      },
      env: {
        BETTER_AUTH_SECRET: secret("BETTER_AUTH_SECRET"),
        BETTER_AUTH_URL: secret("BETTER_AUTH_URL"),
        // The app's own Cloudflare API token, never the deployment token. See decision 0003.
        CLOUDFLARE_APP_TOKEN: calls ? secret("CLOUDFLARE_APP_TOKEN") : optional("CLOUDFLARE_APP_TOKEN"),
        EMAIL_FROM_ADDRESS: secret("EMAIL_FROM_ADDRESS"),
        EMAIL_FROM_NAME: secret("EMAIL_FROM_NAME"),
        OPENROUTER_API_KEY: secret("OPENROUTER_API_KEY"),
        OPENROUTER_EMBEDDING_DIMENSIONS: secret("OPENROUTER_EMBEDDING_DIMENSIONS"),
        OPENROUTER_EMBEDDING_MODEL: secret("OPENROUTER_EMBEDDING_MODEL"),
        OPENROUTER_MODEL: secret("OPENROUTER_MODEL"),
        OPENROUTER_REFERER: secret("OPENROUTER_REFERER"),
        OPENROUTER_TITLE: secret("OPENROUTER_TITLE"),

        CLOUDFLARE_ACCOUNT_ID: calls ? calls.accountId : optional("CLOUDFLARE_ACCOUNT_ID"),
        REALTIMEKIT_APP_ID: calls ? calls.appId : optional("REALTIMEKIT_APP_ID"),
        DB: yield* Database,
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
);

export type AppEnv = Cloudflare.InferEnv<typeof App>;

export default Alchemy.Stack(
  "Initiate",
  {
    providers: Cloudflare.providers(),
    // The app's secrets come from Infisical: `prod` for production and `dev` for every other stage. Other stages
    // use a local `.env` instead when one exists, so someone without Infisical access can still run the app;
    // production never reads it. The shell comes first, so it only fills in what the source lacks, such as the
    // deployment credentials.
    secrets: ({ stage }) =>
      stage !== productionStage && existsSync(".env")
        ? [Secrets.ProcessEnv(), Secrets.DotEnv()]
        : [
            Secrets.ProcessEnv(),
            Infisical.Secrets({
              project: infisicalProject,
              environment: stage === productionStage ? "prod" : "dev",
            }),
          ],
    // `alchemy dev` keeps its state on this machine; deployed stages share one store in Cloudflare, a Durable
    // Object Worker named after the app, with secrets in state encrypted by `ALCHEMY_PASSWORD`.
    state:
      process.env.ALCHEMY_DEV === "true"
        ? Alchemy.localState()
        : Cloudflare.state({ workerName: `${workerName}-state` }).pipe(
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
  }).pipe(
    // Takes over the data resources, queues, workflow, and RealtimeKit app deployed before Alchemy, keeping their data,
    // instead of failing on the conflict. The App's name matches no live Worker, so it is always created.
    Alchemy.AdoptPolicy.adopt(true),
  ),
);
