# 0002. Deploy With Alchemy and Infisical

- Status: Accepted
- Date: 2026-12-20

## Context

Initiate deployed with the beta `cf` CLI from `cloudflare.config.ts`, applied D1 migrations through a wrapper script before each upload, and uploaded every key of a dotenv file, rebuilt in CI from the GitHub `Production` environment, as Worker secrets. Space Tekong, Denizen, and Pennywise, the user's other Cloudflare apps, deploy with Alchemy and read their secrets from Infisical. The user asked on December 20, 2026 to align Initiate with them, keep its data where it is, and keep TanStack Start, Hono, and shadcn/ui on Radix UI.

## Decision

[`alchemy.run.ts`](../../alchemy.run.ts) declares every resource with Alchemy 2.0.0-beta.88, the version Tekong pins:

- **Worker**: `Website.Vite` builds the TanStack Start app from `src/server.ts` with its own Cloudflare Vite plugin, so `vite.config.ts` registers only the app's plugins. It enables `nodejs_compat`, which populates `process.env` from the Worker's secrets.
- **Data**: `D1.Database` with `migrations/`, `R2.Bucket`, and `Vectorize.Index` with 768 cosine dimensions.
- **Messaging**: two `Queues.Queue` resources and a `Queues.Consumer` with the old batch size, retries, wait time, and dead-letter queue.
- **Durable Object and Workflow**: the `Messenger` class with SQLite storage and the `Synchronizer` workflow, both hosted by the Worker.
- **Email and Calls**: an unrestricted `Email.SendEmail` binding and the `RealtimeKit.App` named `initiate`. See [0003](0003-realtimekit-token.md).

The `production` stage adopts every resource deployed before Alchemy under its existing name: the `initiate` Worker with its `initiate.dennise.me` and `initiate.global` custom domains, the `initiate` D1 database (`0981b552-4d0d-47da-8759-61b61ac8b927`), the `initiate` bucket, the `initiate-search` index, both queues and the consumer, the `Messenger` namespace, the `initiate-synchronizer` workflow, and the RealtimeKit app. Other stages append their name and use `workers.dev`.

The `cf` CLI recorded applied migrations in wrangler's `d1_migrations` table, named `<directory>/migration.sql`. Alchemy keeps its history in `__alchemy_migrations` and keys Drizzle's directory layout by directory name, matching either form. On the first deploy it finds no `__alchemy_migrations`, copies the four `d1_migrations` rows into it after checking each against a local file, and applies nothing else. `d1_migrations` stays as it is, frozen. A rehearsal against a copy of the production bookkeeping in SQLite confirmed that the first deploy writes only the new table and its four rows, and the second writes nothing.

Application secrets live in the `initiate` Infisical project, `prod` for production and `dev` for every other stage. Stages other than production read a local `.env` instead when one exists. Deployed state lives in the `initiate-state` Worker, encrypted with `ALCHEMY_PASSWORD`; `alchemy dev` keeps its state on the machine. The workflow logs into Infisical with GitHub's OIDC token through the shared `github-actions` identity, which trusts only `main`, and deploys only after the Quality Gate passes.

### Alternatives Considered

- **Keep the `cf` CLI.** It works, but Initiate would be the only app on it, and its secrets would stay split between dotenv files and GitHub.
- **Look up the existing resources instead of adopting them.** Lookups never change a resource, but the stack would then not describe the production configuration, and other stages could not create their own copies.
- **Reset the migration history.** A new baseline would need a manual edit of the production bookkeeping, while Alchemy already converts wrangler's table.

## Consequences

- One file describes the infrastructure, and a stage is one command away for testing.
- Vectorize has no local emulation, so `just start` creates a per-user index in Cloudflare and needs Cloudflare credentials.
- Local email is stored on disk instead of being sent, unlike the `cf` CLI's remote binding.
- Manual workflow runs deploy only `main`, because the Infisical identity trusts no other branch.
- Losing `ALCHEMY_PASSWORD` loses access to the secrets stored in state.
- The GitHub `Production` environment's secrets and variables become unused after the cutover in the [cutover plan](../plans/2026-12-20-alchemy-cutover.md).

### References

- [Deployment](../guides/deployment.md).
- [Local Development](../guides/development.md).
- [Alchemy Deployment Workflow](../../.github/workflows/deploy.yml).
