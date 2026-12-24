# Deployment

A push to `main` deploys production once the [Quality Gate](../../.github/workflows/test.yml) passes. [Alchemy](https://alchemy.run) then builds the app, applies the migrations, and updates every resource declared in [`alchemy.run.ts`](../../alchemy.run.ts). Preview a deployment with `just plan`.

A second push waits for the running deployment, since stopping one halfway can leave it partly applied. A manual run of the workflow works only from `main`, the one branch Infisical trusts.

## Stages

`just environment=staging deploy` creates a separate copy of the app on a `workers.dev` URL, and `just environment=staging destroy` deletes it with its data. Every stage shares production's RealtimeKit app for calls, so production must exist first. Cloudflare has no API to delete that app, only the dashboard can. See [0009](../decisions/0009-realtimekit-in-alchemy.md).

Production's database, bucket, search index, queues, and Worker are protected: a plan that would replace or delete one fails before anything changes. To do it on purpose, deploy without `protectProduction` on it first.

A deployment fails when a resource name is already taken. Only when the state is lost, `just deploy --adopt` takes over the existing resources by name, including any live Worker with the App's name.

## Secrets

- Set `ALCHEMY_PASSWORD`, `CLOUDFLARE_ACCOUNT_ID`, and `CLOUDFLARE_API_TOKEN` in the shell. The token needs access to Workers Scripts, D1, R2, Vectorize, Queues, Workflows, Turnstile, Realtime, and the Workers routes and custom domains of the `dennise.me` and `initiate.global` zones.
- `ALCHEMY_PASSWORD` encrypts the secrets in the deployment state. Losing it loses them. The state is in the `denizen-state` Worker, which every project shares and the Denizen repository deploys.
- App secrets are in the `initiate` Infisical project: `prod` for production and `dev` for every other stage. Connect once with `bunx alchemy profile edit --add Infisical`, or export an `INFISICAL_TOKEN`.
- Add a new secret to the Worker's `env`, to [`.env.template`](../../.env.template), and to both Infisical environments.
- `CLOUDFLARE_APP_TOKEN` is the token the app itself uses, today only with the account's Realtime permission. Never use the deployment token here. See [0003](../decisions/0003-app-cloudflare-token.md).

## Drift

The [Alchemy Drift workflow](../../.github/workflows/drift.yml) fails, and GitHub emails the owner, when a resource was changed outside Alchemy (exit code 2) or could not be checked (3). Read the printed plan, then undo the change by hand or run `just deploy --detect-drift`, since a plain `just deploy` does not notice it. Passing `--yes` or `--repair` to `just drift` changes production.

## Limits

Sign-in, sign-up, and password reset share a limit per IP address, and sign-in and sign-up also check a Turnstile token. AI calls, searches, and uploads have limits per user, or per IP address for guests. When a limiter itself fails, requests pass and the Worker logs `rate_limit_failed`. See [0006](../decisions/0006-protect-production-and-harden-auth.md).

## Search Index

To write every service, user, and organization into the index again, sign in as an administrator and send `POST /api/admin/synchronize`. Do this after changing the embedding model, and after adding a metadata index, because Vectorize filters only find vectors written after their metadata index exists.

## Data

Migrations run before the new version serves traffic, so each one must work with the version already running. Export the database from the D1 dashboard before a risky migration. D1 Time Travel can restore an earlier point. The search index, bucket, and Durable Object data have no earlier versions to restore.
