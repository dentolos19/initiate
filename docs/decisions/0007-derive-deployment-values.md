# 0007. Derive Deployment Values Instead of Storing Them as Secrets

- Status: Accepted
- Date: 2026-12-21

## Context

Infisical's `prod` and `dev` environments held 13 keys each (see [0005](0005-realtimekit-app-from-secrets.md)). Five of them were not secret and followed from the stage: the auth URL, the OpenRouter referer and title, and the email sender name and address. The `dev` values pointed at `http://localhost:3000`, so a deployed preview stage needed its secrets edited before sign-in worked. The user asked on December 21, 2026 to keep fewer secrets per app and derive such values from the deployment.

## Decision

[`alchemy.run.ts`](../../alchemy.run.ts) binds these keys as plain Worker variables with the same names, so the app reads them as before:

| Key                  | Production                                            | Other Stages                                                            |
| -------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------- |
| `BETTER_AUTH_URL`    | `https://initiate.dennise.me,https://initiate.global` | `Cloudflare.Worker.URL`                                                 |
| `OPENROUTER_REFERER` | `https://initiate.dennise.me`                         | `Cloudflare.Worker.URL`                                                 |
| `OPENROUTER_TITLE`   | `Initiate`                                            | `Initiate (Development)` under `alchemy dev`, else `Initiate (Preview)` |
| `EMAIL_FROM_NAME`    | `Initiate`                                            | `Initiate (Development)` under `alchemy dev`, else `Initiate (Preview)` |
| `EMAIL_FROM_ADDRESS` | `apps@dennise.me`                                     | `apps@dennise.me`                                                       |

`Cloudflare.Worker.URL` resolves to the stage's `workers.dev` URL when deployed and to the local server under `alchemy dev`. The production auth URL lists both custom domains, which [`environment.ts`](../../src/lib/server/environment.ts) splits into the base URL and the trusted origins.

`CLOUDFLARE_APP_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `REALTIMEKIT_APP_ID`, the API keys, the auth secret, and the model settings stay secrets.

### Alternatives Considered

- **Keep them in Infisical.** Every new stage would need its URL edited into the secrets, and the values could drift from the stack's domains.

## Consequences

- Infisical's `prod` and `dev` hold 8 keys each. Delete `BETTER_AUTH_URL`, `OPENROUTER_REFERER`, `OPENROUTER_TITLE`, `EMAIL_FROM_NAME`, and `EMAIL_FROM_ADDRESS` from both environments after the first deploy that includes this change.
- A preview stage signs in on its own `workers.dev` URL without any secret edits.
- Changing the domains or the app's name is a code change in `alchemy.run.ts`.

### References

- [Deployment](../guides/deployment.md#secrets).
- [0005](0005-realtimekit-app-from-secrets.md).
