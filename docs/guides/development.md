# Local Development

This guide covers what goes beyond the [README Setup](../../README.md#setup): the local stage, the database, and checks. Product behavior is in [`PRODUCT.md`](../../PRODUCT.md).

## Local Stage

- `just start` runs `alchemy dev` from [`alchemy.run.ts`](../../alchemy.run.ts) on port 3000. The Worker, D1, R2, the queues, the `Messenger` Durable Object, and the `Synchronizer` workflow run on this machine, and the stage's state stays in `.alchemy/`.
- The local stage is named after the user, such as `dev_dennise`. It reads Infisical's `dev` environment, or `.env` when one exists.
- D1 applies every migration in `migrations/` when `just start` begins. Delete `.alchemy/` to start again with an empty database.
- Vectorize has no local emulation, so the first `just start` creates the stage's own index in Cloudflare, such as `initiate-search-dev-dennise`, and needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the shell. Production's index is never touched. Delete the index from the dashboard when it is no longer needed.
- Email sent through the `EMAIL` binding is stored as `.eml` files under `.alchemy/local/email` instead of being delivered.
- Calls have no local emulation. They use production's RealtimeKit app, which the stack looks up with the Cloudflare credentials in the shell, and need `CLOUDFLARE_APP_TOKEN` from Infisical's `dev` or `.env`. Without that token, the app runs and only calls fail. See [ADR 0009](../decisions/0009-realtimekit-in-alchemy.md).

## Database

- Define tables in [`src/lib/database/schema.ts`](../../src/lib/database/schema.ts), then run `bun x drizzle-kit generate --name <change>` to write a migration to `migrations/<timestamp>_<change>/migration.sql`. Alchemy applies pending migrations on the next `just start` or `just deploy`. Never edit or rename a migration that has been deployed.
- D1 is SQLite and has no interactive transactions. Send related statements as one `batch`, which D1 applies atomically.

## Bindings and Secrets

Bindings and secrets are declared on the Worker's `env` in `alchemy.run.ts`. Code reads bindings with `import { env } from "cloudflare:workers"` or the Hono context, and secrets through [`src/lib/server/environment.ts`](../../src/lib/server/environment.ts). [`src/worker-env.ts`](../../src/worker-env.ts) types `Env` from the stack, so there is no generated types file.

## Rich Text

Community posts, descriptions, and notifications are stored as HTML. Render them only through `sanitizeHtml` in [`src/lib/sanitize.ts`](../../src/lib/sanitize.ts), which keeps formatting and YouTube embeds and removes scripts, event handlers, and unsafe URLs. See [ADR 0004](../decisions/0004-sanitize-rich-text.md).

## Checks

- `just check` runs lint fixes, formatting, and type checks with Bun. It can rewrite files. It needs the route tree in `src/routeTree.gen.ts`, which `just setup`, `just start`, and `bun x tsr generate` write.
- `just test` runs the suites in `tests/*.test.ts`. They use in-memory Miniflare D1 databases or `bun:sqlite` with the migrations applied, so they need no services. Run one file with `bun test tests/<topic>.test.ts`. [`tests/helpers/`](../../tests/helpers) holds the shared test app and bindings.
- `just secure` runs the [security checks](security-checks.md).
- The [Quality Gate](../../.github/workflows/test.yml) runs `just check` and `just test` on pull requests and before every deployment.
