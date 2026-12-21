# 0008. Metadata Index Type Patch

- Status: Accepted
- Date: 2026-12-21

## Context

After [0006](0006-protect-production-and-harden-auth.md) added the `aggregated` metadata index, the weekly drift check reported `AggregatedMetadataIndex` on every run. The index is declared with `indexType: "boolean"`, the only spelling Alchemy `2.0.0-beta.88` accepts, but Cloudflare reports it as `bool`. Alchemy lowercases the reported type without mapping it, so the live index never matched the saved one.

## Decision

- **Patch**: [`patches/@alchemy.run%2Fcloudflare@2.0.0-beta.88.patch`](../../patches/@alchemy.run%2Fcloudflare@2.0.0-beta.88.patch), applied by Bun through `patchedDependencies`, maps a reported `bool` back to `boolean` when Alchemy reads a metadata index.

### Alternatives Considered

- **Declaring `bool`.** Alchemy's type rejects it, and a changed type replaces the index, which would drop the vectors indexed so far.

## Consequences

- The drift check reports the index only when it really differs.
- Remove the patch when Alchemy normalizes the type itself; Bun fails the install if the patched version no longer matches.

### References

- [Protect Production and Harden Authentication](0006-protect-production-and-harden-auth.md).
