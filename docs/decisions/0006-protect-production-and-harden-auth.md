# 0006. Protect Production and Harden Authentication

- Status: Accepted
- Date: 2026-12-21

## Context

An audit of the Alchemy stack on December 21, 2026 found that production had no guard against a replace or delete of its data, kept a cutover-only adopt policy on the whole stack, queued no deploys safely, and had no drift check. It also found that sign-in and sign-up had no rate limit or bot check, and that the production Vectorize index had no metadata indexes while `queryEmbedding` filters on `aggregated`.

## Decision

- **Protection**: On `production`, the D1 database, R2 bucket, Vectorize index, both queues, and the Worker use `RemovalPolicy.protect`. A D1 replacement with an explicit name deletes the old database first, so the plan must refuse it.
- **Adopt Policy**: The stack-wide `AdoptPolicy.adopt(true)` is removed. Everything it adopted is in state, and the plan stays clean without it. `--adopt` remains for recovering lost state.
- **Deploys**: `cancel-in-progress` is `false`, so a second push queues behind a running deploy.
- **Drift**: A weekly workflow runs `just drift` and fails on drift without repairing it.
- **Metadata Index**: `AggregatedMetadataIndex` indexes the boolean `aggregated`. Existing vectors are re-written through the existing admin `POST /api/admin/synchronize`.
- **Rate Limit**: A `Cloudflare.RateLimit` binding allows 10 credential requests per minute per client IP, enforced in the `/api/auth/*` route before Better Auth.
- **Turnstile**: `production` declares a managed widget for `initiate.dennise.me` and `initiate.global`. Better Auth's captcha plugin verifies tokens on sign-in and sign-up, and the shared form renders the widget. Local development and other stages use Cloudflare's always-pass test keys.
- **Observability**: The Worker sets the top-level `enabled: true`.

### Alternatives Considered

- **Better Auth's own rate limiter.** Its default storage is per isolate on Workers, and database storage costs a D1 write per request.
- **A widget for every stage.** It needs hostname bookkeeping for `workers.dev` and gives non-production stages no real protection worth the setup.
- **Captcha on sign-up only.** The plugin covers sign-in at no extra code, and sign-in is the credential-stuffing target.

## Consequences

- Renaming or recreating a production data resource needs a reviewed commit that drops its protection first, and `just destroy` on production refuses.
- The deployment token needs the Account Turnstile Edit permission, or the production plan fails with an authentication error.
- The drift job does not use the `Production` environment, so the Infisical identity must trust its OIDC subject.
- A user behind a shared IP can hit the limit; the limit is generous enough for normal use.
- Search queries that filter on `aggregated` find nothing until the vectors are re-written after the first deploy.

### References

- [Deployment](../guides/deployment.md).
- [0002](0002-alchemy-and-infisical.md).
