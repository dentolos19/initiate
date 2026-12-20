# Alchemy Cutover

Initiate has moved from the `cf` CLI to Alchemy and Infisical. See decisions [0002](../decisions/0002-alchemy-and-infisical.md) and [0003](../decisions/0003-realtimekit-token.md). The code is ready, but production still runs the release deployed by the `cf` CLI, and these commits are not pushed. A push to `main` deploys production, so finish the steps before the cutover first. Delete this plan after the cutover.

## Done

- `alchemy.run.ts`, the Justfile recipes, and the Alchemy Deployment, Quality Gate, and Security Checks workflows. `cloudflare.config.ts`, `database.config.ts`, `scripts/database.ts`, the package scripts, and the `cf`, `@cloudflare/config`, and `@cloudflare/vite-plugin` packages are gone.
- The `initiate` Infisical project with `dev`, `staging`, and `prod` environments. `dev` holds the ten app keys from the local `.env` plus `REALTIMEKIT_APP_ID` and `CLOUDFLARE_ACCOUNT_ID` for local calls, and `prod` the ten app keys from `.env.production`. `REALTIMEKIT_PRESET_NAME` was left out because the code no longer reads it, and the production `REALTIMEKIT_APP_ID` because the app binding replaces it. `staging` is empty, since every stage except production reads `dev`. The shared `GitHub` identity is a Viewer.
- The `ALCHEMY_PASSWORD`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `INFISICAL_IDENTITY_ID` repository secrets, matching Tekong. `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` already existed and were overwritten with the values used for `just plan`.
- The `.env.production` values of the GitHub `Production` environment's ten variables match them exactly.
- On December 20, 2026, `just plan` bootstrapped the `initiate-state` store and showed the `Database`, `Bucket`, `SearchIndex`, `Notifications`, `NotificationsDeadLetter`, `Synchronizer`, and `Calls` resources as adopted, with no replacement or deletion. The `App` Worker and `NotificationsConsumer` showed as created, because their inputs resolve only during the deploy; the stack's adopt policy takes over the existing `initiate` Worker and its consumer then, and a queue holds only one Worker consumer. The plan ran with a placeholder `REALTIMEKIT_API_TOKEN`.
- A rehearsal of the first deploy's migration step against a copy of the production bookkeeping copied the four `d1_migrations` rows into `__alchemy_migrations` and ran no migration.
- `just start` served the app, and a sign-up landed in the local D1 database. It created the `initiate-search-dev-dennise` index in Cloudflare.

## Before the Cutover

1. **Create the Realtime Token**: In the Cloudflare dashboard, create an account API token named `initiate-realtimekit` with only the account's `Realtime` edit permission. Store it as `REALTIMEKIT_API_TOKEN` in Infisical `prod`, and in `dev` for local calls. Production fails to plan without it.
2. **Check Secrets**: Confirm that `BETTER_AUTH_SECRET` and `OPENROUTER_API_KEY` in Infisical `prod` match the GitHub `Production` environment secrets that the live Worker uses. They were loaded from `.env.production`, and GitHub secrets cannot be read back. A different `BETTER_AUTH_SECRET` signs every user out.
3. **Check the Token**: The repository's `CLOUDFLARE_API_TOKEN` needs Workers Scripts, D1, R2, Vectorize, Queues, Workflows, Realtime, and the Workers routes and custom domains of the `dennise.me` and `initiate.global` zones. `just plan` only read resources, so the deploy is the first real test.
4. **Record a Restore Point**: Note the current D1 Time Travel bookmark of the `initiate` database, or export it from the dashboard.
5. **Plan Again**: Run `just plan` with the real token in Infisical and check that nothing is replaced or deleted.

## Cutover

1. Push these commits to `main`. The Alchemy Deployment workflow runs the Quality Gate, then adopts the `initiate` Worker in place, since it already hosts `Messenger`, uploads the new version with `nodejs_compat`, keeps both custom domains, copies the migration history into `__alchemy_migrations`, and updates the queue consumer.
2. Check sign-in, the marketplace and semantic search, messages, a call, a notification, and the synchronizer on the platform development page on `initiate.dennise.me` and `initiate.global`.
3. Confirm that `__alchemy_migrations` holds four rows and that the Worker no longer has the `CLOUDFLARE_API_TOKEN`, `ELEVENLABS_AGENT_ID`, and `ELEVENLABS_API_KEY` secrets. Delete any that remain in the dashboard.
4. Rotate the deployment token, since the Worker held it as `CLOUDFLARE_API_TOKEN`, and update the repository secret and local credentials.
5. Remove these from the GitHub `Production` environment, keeping the environment itself:
   - Secrets: `BETTER_AUTH_SECRET` and `OPENROUTER_API_KEY`.
   - Variables: `BETTER_AUTH_URL`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`, `OPENROUTER_EMBEDDING_DIMENSIONS`, `OPENROUTER_EMBEDDING_MODEL`, `OPENROUTER_MODEL`, `OPENROUTER_REFERER`, `OPENROUTER_TITLE`, `REALTIMEKIT_APP_ID`, and `REALTIMEKIT_PRESET_NAME`.
6. Delete the local `.env.production`, and remove `REALTIMEKIT_PRESET_NAME` from the local `.env`.
7. Delete the `initiate-search-dev-dennise` index if local semantic search is not needed.

## Rollback

Until the GitHub `Production` environment values are removed, check out `3cf8eb4`, run `just install`, and run `just environment=production deploy` with the old values in `.env.production` and the deployment credentials in the shell. The `cf` CLI reads `d1_migrations`, which Alchemy leaves unchanged, so it applies nothing. Writes made after the cutover stay in D1, R2, and Vectorize.
