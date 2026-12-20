# Alchemy Cutover

Initiate has moved from the `cf` CLI to Alchemy and Infisical. See decisions [0002](../decisions/0002-alchemy-and-infisical.md) and [0003](../decisions/0003-app-cloudflare-token.md). Production switched to the new `initiate-app` Worker on December 20, 2026, and the old `initiate` Worker was deleted the same day. What remains is the cleanup below, after which this plan is deleted.

## Done

- `alchemy.run.ts`, the Justfile recipes, and the Alchemy Deployment, Quality Gate, and Security Checks workflows. `cloudflare.config.ts`, `database.config.ts`, `scripts/database.ts`, the package scripts, and the `cf`, `@cloudflare/config`, and `@cloudflare/vite-plugin` packages are gone.
- The `initiate` Infisical project with `dev`, `staging`, and `prod` environments, holding the app keys and `CLOUDFLARE_APP_TOKEN`, an account API token with only the `Realtime` edit permission. `prod` matches `.env.production`. `staging` is empty, since every stage except production reads `dev`. The shared `GitHub` identity is a Viewer.
- The `ALCHEMY_PASSWORD`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `INFISICAL_IDENTITY_ID` repository secrets, matching Tekong, and the `initiate-state` Alchemy state store.

## Cutover

On December 20, 2026, with no running `Synchronizer` instances:

1. A D1 Time Travel bookmark of the `initiate` database was recorded before the first deploy: `00000289-00000000-00005147-e71d948f5799d67b3fce10e2a65eb4f2`.
2. The `initiate-app` Worker deployed from a workstation on `workers.dev` only, adopting the database, bucket, index, queues, workflow, and RealtimeKit app. It copied the four `d1_migrations` rows into `__alchemy_migrations` and ran no migration, and rebound the `initiate-synchronizer` workflow to `initiate-app`.
3. `initiate.dennise.me` and `initiate.global` moved from `initiate` to `initiate-app` with `PUT /accounts/{account}/workers/domains` and `override_existing_origin`, with no failed requests. The old Worker had no cron schedules.
4. The `initiate-notifications` consumer was recreated on `initiate-app` with the same settings and dead-letter queue, since Alchemy refuses to take over a consumer of a Worker it did not deploy.
5. The old `initiate` Worker, which held the deployment token as its `CLOUDFLARE_API_TOKEN` secret, was deleted at the user's request.

## Rollback

There is no old Worker to move the domains back to. To roll back:

1. Delete the `initiate-notifications` consumer of `initiate-app`, since a queue holds one Worker consumer.
2. Check out `3cf8eb4`, run `just install`, put the old values in `.env.production` with `CLOUDFLARE_ACCOUNT_ID` and a Realtime token as `CLOUDFLARE_API_TOKEN`, and run `just environment=production deploy` with the deployment credentials in the shell. It recreates the `initiate` Worker, its consumer, and its workflow binding. The `cf` CLI reads `d1_migrations`, which Alchemy leaves unchanged, so it applies nothing.
3. If the deploy cannot attach the domains while they are on `initiate-app`, move both back with `PUT /accounts/{account}/workers/domains` (`service: "initiate"`, `override_existing_origin: true`).
4. Pause pushes to `main` until the stack is fixed, since the next Alchemy deploy takes the domains, consumer, and workflow again.

Writes made after the cutover stay in D1, R2, and Vectorize.

## Now

1. Rotate the deployment token, since the deleted Worker held it, and update the repository secret and local credentials.
2. Add `CLOUDFLARE_APP_TOKEN` to the local `.env`, and remove `REALTIMEKIT_PRESET_NAME` from it.
3. Delete the `initiate-search-dev-dennise` index if local semantic search is not needed.

## After a Week Without Rollback

1. Remove these from the GitHub `Production` environment, keeping the environment itself:
   - Secrets: `BETTER_AUTH_SECRET` and `OPENROUTER_API_KEY`.
   - Variables: `BETTER_AUTH_URL`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`, `OPENROUTER_EMBEDDING_DIMENSIONS`, `OPENROUTER_EMBEDDING_MODEL`, `OPENROUTER_MODEL`, `OPENROUTER_REFERER`, `OPENROUTER_TITLE`, `REALTIMEKIT_APP_ID`, and `REALTIMEKIT_PRESET_NAME`.
2. Delete the local `.env.production`.
3. Delete this plan.
