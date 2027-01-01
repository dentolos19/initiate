# Local Development

`just start` runs the Worker, D1, R2, queues, and workflows on this machine. It reads secrets from Infisical's `dev` environment. A local `.env` overrides the values it lists. Delete `.alchemy/` to start again with an empty database.

`src/routeTree.gen.ts` is written by the running server. `bun x tsr generate` writes it without one.

## Secrets

Connect Alchemy to Infisical once.

```sh
bunx alchemy profile edit --add Infisical
```

To try another value, set only that one in `.env`. Without Infisical access, copy [`.env.template`](../../.env.template) to `.env` and fill in your own keys, or ask the owner for them. Production never reads `.env`.

## Cloudflare Services

- Vectorize has no local version, so the first `just start` creates an index for you in Cloudflare, such as `initiate-search-dev-dennise`. It needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the shell. Delete the index in the dashboard when you no longer need it.
- Calls use production's RealtimeKit app and need `CLOUDFLARE_APP_TOKEN`. Without it, only calls fail. See [0009](../decisions/0009-realtimekit-in-alchemy.md).
- Email is stored as `.eml` files in `.alchemy/local/email` instead of being delivered.

## Database

- After changing [`schema.ts`](../../src/lib/database/schema.ts), run `bun x drizzle-kit generate --name <change>`. The migration applies on the next `just start` or deployment. Never edit or rename one that has been deployed.
- D1 is SQLite and has no interactive transactions. Send related statements as one `batch`, which applies as a whole.
- Tests run against in-memory databases with every migration applied. The shared test app and bindings are in [`tests/helpers/`](../../tests/helpers).

## Bindings

Declare bindings and secrets on the Worker's `env` in [`alchemy.run.ts`](../../alchemy.run.ts). [`src/worker-env.ts`](../../src/worker-env.ts) types `Env` from it, so there is no types file to generate. Read secrets through [`src/lib/server/environment.ts`](../../src/lib/server/environment.ts).
