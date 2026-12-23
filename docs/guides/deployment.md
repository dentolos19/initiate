# Deployment

[Alchemy](https://alchemy.run) deploys every Cloudflare resource from [`alchemy.run.ts`](../../alchemy.run.ts): the `initiate-app` Worker on `initiate.dennise.me` and `initiate.global`, built from the TanStack Start app by `Website.Vite`, the D1 database, the R2 bucket, the Vectorize index, the notification queue with its dead-letter queue and consumer, the `Messenger` Durable Object, and the `Synchronizer` workflow. It builds the app, applies the migrations in `migrations/` to D1, and creates or updates everything in one step. See [ADR 0002](../decisions/0002-alchemy-and-infisical.md).

| Command                           | Action                                                               |
| --------------------------------- | -------------------------------------------------------------------- |
| `just plan`                       | Preview the changes `just deploy` would make, with the same options. |
| `just drift`                      | Compare the `production` stage with the live account. Never repairs. |
| `just deploy`                     | Deploy the `production` stage with Infisical's `prod` secrets.       |
| `just environment=staging deploy` | Deploy a separate `staging` stage with Infisical's `dev` secrets.    |
| `just environment=<name> destroy` | Delete every resource of a stage. Without `environment`, it refuses. |

## Stages

`environment` selects the stage. An empty environment or `production` deploys the `production` stage; any other name deploys its own stage. `workerName` in `alchemy.run.ts` is the only hard-coded name, and every resource name derives from it.

| Resource          | Production                   | Other Stages, Such as `staging`      |
| ----------------- | ---------------------------- | ------------------------------------ |
| Worker            | `initiate-app`               | `initiate-app-staging`               |
| D1 Database       | `initiate`                   | `initiate-staging`                   |
| R2 Bucket         | `initiate`                   | `initiate-staging`                   |
| Vectorize Index   | `initiate-search`            | `initiate-search-staging`            |
| Queue             | `initiate-notifications`     | `initiate-notifications-staging`     |
| Dead-Letter Queue | `initiate-notifications-dlq` | `initiate-notifications-dlq-staging` |
| Workflow          | `initiate-synchronizer`      | `initiate-synchronizer-staging`      |
| Durable Object    | `Messenger` on the Worker    | `Messenger` on the stage's Worker    |
| Domains           | Both custom domains          | The stage's `workers.dev` URL        |

The `production` stage adopted the resources deployed before Alchemy under these names, keeping their data, and now tracks them in state. The stack no longer adopts by default; pass `--adopt` (`just deploy --adopt`) only to recover from lost state. The App is a new Worker, `initiate-app`, which replaced the `initiate` Worker that the `cf` CLI deployed; never give it the name of a live Worker, since `--adopt` would take it over. The `production` stage owns the `initiate` RealtimeKit app and its `member` preset. Every other stage looks the app up by name and shares it, so `production` must be deployed first. Cloudflare has no API to delete an app: `just destroy` only forgets it, and it is deleted in the dashboard. See [ADR 0009](../decisions/0009-realtimekit-in-alchemy.md).

Deployed stages keep their state in Cloudflare, in the `initiate-state` Worker, so CI and every machine with the Cloudflare credentials share it. Secrets stored in state are encrypted with `ALCHEMY_PASSWORD`; keep it in a password manager, since losing it loses access to them. The deployment token needs access to Workers Scripts, D1, R2, Vectorize, Queues, Workflows, Turnstile, Realtime, and the Workers routes and custom domains of the `dennise.me` and `initiate.global` zones.

## Secrets

Application secrets live in the `initiate` project in [Infisical](https://infisical.com): the `production` stage reads the `prod` environment, and every other stage reads `dev` unless a local `.env` exists. `production` never reads `.env`. The keys are listed in [`.env.template`](../../.env.template). Add any new key to the Worker's `env` in `alchemy.run.ts`, to `.env.template`, and to both Infisical environments.

- `BETTER_AUTH_URL`, `OPENROUTER_REFERER`, `OPENROUTER_TITLE`, `EMAIL_FROM_NAME`, and `EMAIL_FROM_ADDRESS` are not secrets. The stack derives them from the stage: production uses its custom domains and the name `Initiate`, and every other stage uses the URL its Worker is served at and the name `Initiate (Preview)`, or `Initiate (Development)` under `alchemy dev`. The sender address is always `apps@dennise.me`. See [ADR 0007](../decisions/0007-derive-deployment-values.md).
- `CLOUDFLARE_APP_TOKEN` is the app's own Cloudflare API token, which the Worker uses for every Cloudflare API it calls, currently RealtimeKit. It holds only the permissions those calls need, today the account's Realtime permission; add a permission in the dashboard when a feature needs one. Never use the deployment token here. A deployed stage fails to plan without it. See [ADR 0003](../decisions/0003-app-cloudflare-token.md).
- `REALTIMEKIT_APP_ID` and `CLOUDFLARE_ACCOUNT_ID` are not secrets. The stack binds them from the RealtimeKit app.

Supply `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `ALCHEMY_PASSWORD` through the process environment. Locally, connect a machine identity once with `bunx alchemy profile edit --add Infisical`, or export an `INFISICAL_TOKEN`.

## Automatic Deployment

A push to `main` runs the [Alchemy Deployment workflow](../../.github/workflows/deploy.yml) after the [Quality Gate](../../.github/workflows/test.yml) passes. It uses the GitHub `Production` environment, sets the deployment credentials from repository secrets, logs into Infisical with its OIDC token through the machine identity in `INFISICAL_IDENTITY_ID`, and runs `just deploy --yes`, since a push to `main` approves the plan printed in the log. Deployments queue: a second push waits for the running deploy instead of cancelling it mid-apply. A manual run deploys the selected branch, but the Infisical identity trusts only `main`, so a manual run from another branch fails before deploying.

## Drift

The [Alchemy Drift workflow](../../.github/workflows/drift.yml) runs `just drift` every Saturday at 00:00 UTC and on demand. It reads the live `production` resources and compares them with state, never repairing them. Exit code 2 means drift, such as a dashboard edit, and 3 means a resource could not be checked because a deploy was interrupted; either fails the job and emails the owner. To fix drift, run `just plan` and `just deploy`. It does not use the `Production` environment, so the Infisical identity must trust the job's OIDC subject.

## Protection

On `production`, the D1 database, R2 bucket, Vectorize index, both queues, and the Worker carry the `protect` removal policy. A plan that would replace or delete one fails before anything is applied. To rename or recreate one on purpose, drop `protectProduction` from it in `alchemy.run.ts` in a reviewed commit first. The policy is not a prop, so the plan lists it as a noop. See [ADR 0006](../decisions/0006-protect-production-and-harden-auth.md).

## Authentication Limits

- **Turnstile**: `production` declares a managed `Auth` widget for both custom domains and binds its keys as `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Local development and other stages use Cloudflare's always-pass test keys, which work on any hostname. Sign-in and sign-up send the token in `x-captcha-response`, and Better Auth's captcha plugin verifies it. Neither key lives in Infisical.
- **Rate Limit**: the `AUTH_LIMITER` binding allows 10 credential requests per minute per client IP (`cf-connecting-ip`) across sign-in, sign-up, and password reset, then answers 429. Without a client IP, as in `alchemy dev`, requests pass.

## API Limits

Three more bindings limit paid or heavy API routes per minute, per user, or per client IP for guests. `createLimitMiddleware` in [`src/lib/server/middlewares.ts`](../../src/lib/server/middlewares.ts) answers 429 when one runs out. Searches fall back to matching text, and suggested services fall back to popular ones.

| Binding        | Namespace ID | Requests per Minute | Used By                                                   |
| -------------- | ------------ | ------------------- | --------------------------------------------------------- |
| `AUTH_LIMITER` | `1100`       | 10                  | Sign-in, sign-up, and password reset                      |
| `AI_LIMIT`     | `1101`       | 20                  | The advisor and every other AI call                       |
| `SEARCH_LIMIT` | `1102`       | 60                  | Searches, suggestions, and saves that create an embedding |
| `UPLOAD_LIMIT` | `1103`       | 30                  | File uploads                                              |

Give each new rate limit binding in the account its own namespace ID. When a limiter fails, requests pass and the Worker logs `rate_limit_failed`.

## Search Index

Vectorize filters only on indexed metadata. The `AggregatedMetadataIndex` resource indexes `aggregated`, which no search filters on today. Vectors written before a metadata index exists are not indexed for it, so after the first deploy that creates it, re-write every vector by running the Synchronizer workflow once: sign in as an admin and `POST /api/admin/synchronize`. It re-embeds every service, user, and organization into the index.

## Data

- Migrations run on every deploy, before the new Worker version serves traffic, so keep each migration compatible with the running version.
- Alchemy records applied migrations in `__alchemy_migrations`. The `d1_migrations` table holds the history written by the `cf` CLI; Alchemy copies it once on the first deploy and never writes to it again. See [ADR 0002](../decisions/0002-alchemy-and-infisical.md).
- Before a risky migration, export the stage's database from the D1 dashboard, and use D1 Time Travel to restore it to an earlier point when a release corrupts data.
- Vectorize, R2, and Durable Object data are not versioned. Destroying a stage deletes its index, bucket, and objects.
