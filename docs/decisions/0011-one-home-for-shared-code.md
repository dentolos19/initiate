# 0011. Give Shared Code One Home

- Status: Accepted
- Date: 2026-12-24

## Context

Hooks lived in both `src/lib/hooks.ts` and `src/lib/hooks/`. The names `backend`, `server`, and `store` in `src/lib/` did not say which code ran in the browser, on the server, or held fixed lists. Providers were in `src/lib/` although they are components. Access checks and mail templates were spread over the server folder.

## Decision

Each kind of shared code has one folder, and the other live web apps follow the same outline:

| Folder                      | Holds                                                                        |
| --------------------------- | ---------------------------------------------------------------------------- |
| `src/components/`           | Components that more than one page uses. Primitives are in `ui/`.            |
| `src/components/providers/` | React context providers.                                                     |
| `src/hooks/`                | React hooks that more than one page uses.                                    |
| `src/lib/client/`           | The typed client that pages use to call the API, with its response schemas.  |
| `src/lib/options/`          | Fixed lists that forms and filters show, such as countries and order states. |
| `src/lib/server/`           | Server code only: API routes, access checks, mail, and integrations.         |
| `src/lib/database/`         | The schema, its relations, and shared query parts.                           |

Code that one route uses stays beside it in `-components/`. A server-only module outside `src/lib/server/` ends in `.server.ts`, so the build stops it from reaching the browser. Page URLs did not change.

### Alternatives Considered

- **Keep the folders and only merge the hooks.** The least work, but the overlapping names would keep sending new code to the wrong place.
- **Group everything by feature.** The API, its client, and the pages cut the features differently, so most files would still be shared.

## Consequences

- Older decisions name paths from before this change.
- Files in `src/lib/server/` carry no `.server.ts` suffix, so nothing in the browser may import from there except through a server function.
