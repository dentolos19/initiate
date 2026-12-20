# 0003. Call RealtimeKit With a Realtime-Only Token

- Status: Accepted
- Date: 2026-12-20

## Context

Calls create RealtimeKit meetings and participant tokens through the Cloudflare API from inside the Worker. Under the `cf` CLI, the workflow copied the deployment's `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` into the Worker as secrets, so the Worker held a token that can change every Worker, database, and domain on the account. Under Alchemy, the shell's variables also reach the secrets lookup, so a Worker secret named `CLOUDFLARE_API_TOKEN` would again receive the deployment token.

## Decision

- **Token**: The Worker reads `REALTIMEKIT_API_TOKEN`, a separate account API token with only the `Realtime` permission, which covers RealtimeKit. It lives in Infisical: `prod` for production, and `dev` when calls should work in other stages. The deployment token cannot create API tokens, so this one is created in the dashboard.
- **App**: Deployed stages declare the `initiate` RealtimeKit app and bind its `REALTIMEKIT_APP_ID` and `CLOUDFLARE_ACCOUNT_ID` from it. RealtimeKit has no rename or delete API, so every stage shares that app and destroying a stage only forgets it.
- **Local Development**: RealtimeKit has no local emulation, so `alchemy dev` skips the app and reads all three values from the stage's secrets, defaulting to empty. The app runs without them, and calls fail until they are set.
- **Fail Closed**: A deployed stage without `REALTIMEKIT_API_TOKEN` fails to plan instead of deploying without calls.

### Alternatives Considered

- **Pass the deployment token to the Worker.** It works without dashboard steps, but a leak through the Worker would expose the whole account.
- **Create the token with Alchemy's `AccountApiToken` resource.** The deployment token would then need permission to create tokens, which is broader than deploying.
- **Keep the app ID as a secret.** It works, but the stack would not describe the app.

## Consequences

- A production deploy needs the Realtime token in Infisical `prod` first; it is a step in the [cutover plan](../plans/2026-12-20-alchemy-cutover.md).
- Rotating the deployment token no longer affects calls, and rotating the Realtime token needs only an Infisical update and a deploy.

### References

- [Deployment](../guides/deployment.md#secrets).
- [RealtimeKit Integration](../../src/lib/server/integrations/realtimekit.ts).
