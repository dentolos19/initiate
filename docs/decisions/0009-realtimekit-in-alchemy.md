# 0009. Manage RealtimeKit With Alchemy

- Status: Accepted
- Date: 2026-12-23
- Supersedes: [0005](0005-realtimekit-app-from-secrets.md).

## Context

Under [0005](0005-realtimekit-app-from-secrets.md), the RealtimeKit app was made by hand and its ID was stored as a secret. The app asked for a preset named `group_call_host`, which did not exist there, so Cloudflare refused every participant and no call could start. Nothing in the repository described the preset. The user asked on December 23, 2026 to create RealtimeKit through Alchemy and delete the app made by hand.

## Decision

- **Stack**: `production` declares the `initiate` RealtimeKit app and its `member` preset in [`alchemy.run.ts`](../../alchemy.run.ts), with Alchemy's default permissions. Other stages look the app up, because Cloudflare has no API to delete an app that a stage leaves behind.
- **Bindings**: `REALTIMEKIT_APP_ID` and `CLOUDFLARE_ACCOUNT_ID` come from the app and are no longer secrets. `CLOUDFLARE_APP_TOKEN` stays one; see [0003](0003-app-cloudflare-token.md).
- **Preset**: Everyone in a call joins with `member`, named in [`environment.ts`](../../src/lib/server/environment.ts).

### Alternatives Considered

- **Create the missing preset by hand.** Calls would work, but the next change in the dashboard could break them again without a trace in the repository.

## Consequences

- The deployment token needs the Realtime permission again.
- The drift check covers the app and its preset.
- Every stage's calls share one app, so test meetings appear beside production's.

### References

- [Deployment](../guides/deployment.md).
- [Development](../guides/development.md).
