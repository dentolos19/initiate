# 0003. Give the App Its Own Cloudflare Token

- Status: Superseded in part by 0005
- Date: 2026-12-20

## Context

Calls create RealtimeKit meetings and participant tokens through the Cloudflare API from inside the Worker. Under the `cf` CLI, the workflow copied the deployment's `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` into the Worker as secrets, so the Worker held a token that can change every Worker, database, and domain on the account. Under Alchemy, the shell's variables also reach the secrets lookup, so a Worker secret named `CLOUDFLARE_API_TOKEN` would again receive the deployment token. The user asked on December 20, 2026 for the app's token to serve any Cloudflare API the app calls, not only RealtimeKit.

## Decision

- **Token**: The Worker reads `CLOUDFLARE_APP_TOKEN`, the app's general-purpose Cloudflare API token, separate from the deployment token. It is an account API token that holds only the permissions the app's own API calls need, which is the `Realtime` edit permission for RealtimeKit today. A feature that calls another Cloudflare API adds that permission to this token. It lives in Infisical: `prod` for production, and `dev` for other stages and local calls. The deployment token cannot create API tokens, so this one is created and edited in the dashboard.
- **App**: Deployed stages declare the `initiate` RealtimeKit app and bind its `REALTIMEKIT_APP_ID` and `CLOUDFLARE_ACCOUNT_ID` from it. RealtimeKit has no rename or delete API, so every stage shares that app and destroying a stage only forgets it.
- **Local Development**: RealtimeKit has no local emulation, so `alchemy dev` skips the app and reads all three values from the stage's secrets, defaulting to empty. The app runs without them, and calls fail until they are set.
- **Fail Closed**: A deployed stage without `CLOUDFLARE_APP_TOKEN` fails to plan instead of deploying without calls.

### Alternatives Considered

- **Pass the deployment token to the Worker.** It works without dashboard steps, but a leak through the Worker would expose the whole account.
- **One token per Cloudflare product.** Each stays narrow, but every new API call would need another secret in the stack, `.env.template`, and both Infisical environments.
- **Create the token with Alchemy's `AccountApiToken` resource.** The deployment token would then need permission to create tokens, which is broader than deploying.
- **Keep the app ID as a secret.** It works, but the stack would not describe the app.

## Consequences

- Granting the app a new Cloudflare permission is a token edit in the dashboard, with no deploy.
- The token's permissions grow with the app, so review them when a feature that needed one is removed.
- Rotating the deployment token no longer affects the app, and rotating the app token needs only an Infisical update and a deploy.

### References

- [Deployment](../guides/deployment.md#secrets).
- [RealtimeKit Integration](../../src/lib/server/integrations/realtimekit.ts).
