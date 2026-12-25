# 0002. Deploy With Alchemy and Infisical

- Status: Superseded in part by 0005 and 0006
- Date: 2026-12-20

## Context

Initiate deployed with the beta `cf` CLI from `cloudflare.config.ts`, applied D1 migrations through a wrapper script before each upload, and uploaded every key of a dotenv file, rebuilt in CI from the GitHub `Production` environment, as Worker secrets. Space Tekong, Denizen, and Pennywise, the user's other Cloudflare apps, deploy with Alchemy and read their secrets from Infisical. The user asked on December 20, 2026 to align Initiate with them, keep its data where it is, and keep TanStack Start, Hono, and shadcn/ui on Radix UI.

## Decision

[`alchemy.run.ts`](../../alchemy.run.ts) declares every resource with Alchemy 2.0.0-beta.88, the version Tekong pins:

- **Worker**: `Website.Vite` builds the TanStack Start app from `src/server.ts` with its own Cloudflare Vite plugin, so `vite.config.ts` registers only the app's plugins, into a new Worker named `initiate-app` (`initiate-app-<stage>` elsewhere), like Space Tekong's `tekong-app`. It enables `nodejs_compat`, which populates `process.env` from the Worker's secrets.
- **Data**: `D1.Database` with `migrations/`, `R2.Bucket`, and `Vectorize.Index` with 768 cosine dimensions.
- **Messaging**: two `Queues.Queue` resources and a `Queues.Consumer` with the old batch size, retries, wait time, and dead-letter queue.
- **Durable Object and Workflow**: the `Messenger` class with SQLite storage and the `Synchronizer` workflow, both hosted by the Worker.
- **Email and Calls**: an unrestricted `Email.SendEmail` binding and the `RealtimeKit.App` named `initiate`. See [0003](0003-app-cloudflare-token.md).

The `production` stage adopts the data and messaging resources deployed before Alchemy under their existing names: the `initiate` D1 database (`0981b552-4d0d-47da-8759-61b61ac8b927`), the `initiate` bucket, the `initiate-search` index, both queues and the consumer, the `initiate-synchronizer` workflow, and the RealtimeKit app. Other stages append their name and use `workers.dev`.

The `initiate` Worker that the `cf` CLI deployed is never adopted. Adopting a live Worker uploads a placeholder script that answers every request with a 503 until the real upload finishes, which broke Space Tekong's first deploy, and renaming a Worker already in state replaces it, deleting the old one. Production instead cut over on December 20, 2026:

- **New Worker**: `initiate-app` deployed from a workstation without its custom domains, on its `workers.dev` URL, against the production data. Its `Messenger` objects start empty, which is safe because they only fan out WebSocket messages and store nothing.
- **Domains**: `initiate.dennise.me` and `initiate.global` moved to `initiate-app` with the Workers domains API and `override_existing_origin`, with no failed requests, since Alchemy refuses a hostname attached to another Worker.
- **Consumer and Workflow**: A queue holds one Worker consumer, and Alchemy refuses to take over one that points at a Worker it did not deploy, so the `initiate-notifications` consumer was recreated on `initiate-app` with the same settings, which the stack then adopts. The first deploy rebound the `initiate-synchronizer` workflow to `initiate-app`.
- **Old Worker**: The user asked for the `initiate` Worker to be deleted once the domains, consumer, and workflow were on `initiate-app`, rather than kept for a week.

The `cf` CLI recorded applied migrations in wrangler's `d1_migrations` table, named `<directory>/migration.sql`. Alchemy keeps its history in `__alchemy_migrations` and keys Drizzle's directory layout by directory name, matching either form. On the first deploy it finds no `__alchemy_migrations`, copies the four `d1_migrations` rows into it after checking each against a local file, and applies nothing else. `d1_migrations` stays as it is, frozen. A rehearsal against a copy of the production bookkeeping in SQLite confirmed that the first deploy writes only the new table and its four rows, and the second writes nothing.

Application secrets live in the `initiate` Infisical project, `prod` for production and `dev` for every other stage. Stages other than production read a local `.env` instead when one exists. Deployed state lives in the `initiate-state` Worker, encrypted with `ALCHEMY_PASSWORD`; `alchemy dev` keeps its state on the machine. The workflow logs into Infisical with GitHub's OIDC token through the shared `github-actions` identity, which trusts only `main`, and deploys only after the Quality Gate passes.

### Alternatives Considered

- **Keep the `cf` CLI.** It works, but Initiate would be the only app on it, and its secrets would stay split between dotenv files and GitHub.
- **Adopt the `initiate` Worker in place.** It serves a 503 placeholder during the deploy.
- **Detach the domains, then deploy.** The site is down until the new Worker attaches them.
- **Look up the existing resources instead of adopting them.** Lookups never change a resource, but the stack would then not describe the production configuration, and other stages could not create their own copies.
- **Reset the migration history.** A new baseline would need a manual edit of the production bookkeeping, while Alchemy already converts wrangler's table.

## Consequences

- One file describes the infrastructure, and a stage is one command away for testing.
- Vectorize has no local emulation, so `just start` creates a per-user index in Cloudflare and needs Cloudflare credentials.
- Local email is stored on disk instead of being sent, unlike the `cf` CLI's remote binding.
- Manual workflow runs deploy only `main`, because the Infisical identity trusts no other branch.
- Losing `ALCHEMY_PASSWORD` loses access to the secrets stored in state.
- Deploying with `--adopt` would take over any live Worker that shares the App's name, so the App keeps a name no other Worker uses. The stack no longer adopts by default; see [0006](0006-protect-production-and-harden-auth.md).
- Rolling back means redeploying `3cf8eb4` with the `cf` CLI and a `.env.production` rebuilt from Infisical `prod`, which recreates the `initiate` Worker, and moving the domains, consumer, and workflow back to it. Writes made after the cutover stay in D1, R2, and Vectorize.
- The GitHub `Production` environment's secrets and variables became unused at the cutover and were removed.
- On December 25, 2026, the production Worker was renamed in place from `initiate-app` to `initiate`, because the app's main resources share its plain name. Cloudflare kept the Worker's ID, domains, and data. Mentions of `initiate-app` in earlier text use the old name.

### References

- [Deployment](../guides/deployment.md).
- [Local Development](../guides/development.md).
- [Alchemy Deployment Workflow](../../.github/workflows/deploy.yml).
