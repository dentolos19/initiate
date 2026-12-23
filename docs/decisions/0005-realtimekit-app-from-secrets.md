# 0005. Read the RealtimeKit App From Secrets

- Status: Superseded by 0009
- Date: 2026-12-20
- Supersedes: The `RealtimeKit.App` resource in [0002](0002-alchemy-and-infisical.md), and the derived app and local fallback in [0003](0003-app-cloudflare-token.md).

## Context

Under [0003](0003-app-cloudflare-token.md), deployed stages declared the `initiate` RealtimeKit app in the stack and bound `REALTIMEKIT_APP_ID` and `CLOUDFLARE_ACCOUNT_ID` from it, while local development, which has no RealtimeKit emulation, read both from Infisical's `dev` environment. The two Infisical environments therefore held different keys. The user asked on December 20, 2026 to keep both values directly in the secrets of both environments instead of deriving them.

## Decision

- **Secrets**: `CLOUDFLARE_APP_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `REALTIMEKIT_APP_ID` live in Infisical's `prod` and `dev` with the same values, since every stage shares the one `initiate` RealtimeKit app. Both environments hold the same 13 keys.
- **Stack**: [`alchemy.run.ts`](../../alchemy.run.ts) no longer declares the RealtimeKit app. It binds all three values from secrets. Deployed stages fail to plan without them; local development defaults them to empty, so the app runs and only calls fail.
- **App**: RealtimeKit has no delete API, so removing the resource only forgets it from state. The app stays on the account with its meetings.
- **Account**: The shell's `CLOUDFLARE_ACCOUNT_ID` comes before Infisical in the secrets lookup. It is the same account, so the Worker gets the same value either way.

### Alternatives Considered

- **Keep deriving the values from the app.** The stack describes the app, but the environments differ, and local calls need values Infisical's `dev` does not hold.

## Consequences

- The stack no longer creates the RealtimeKit app for a new account or a fresh stage. Create it in the dashboard first, and store its ID in both environments.
- The deployment token no longer needs the Realtime permission. Only the app's own token uses RealtimeKit.

### References

- [Deployment](../guides/deployment.md#secrets).
- [Development](../guides/development.md).
