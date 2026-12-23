# 0010. Limit Conversation Files To Their Participants

- Status: Accepted
- Date: 2026-12-23

## Context

`/assets/<id>` served every upload to anyone with its link. That suits logos and banners, which guests see, but files and voice messages sent in a conversation used the same links. A forwarded or leaked link exposed them for good, without a session.

## Decision

An upload can name the room it belongs to. The API checks that the uploader takes part in the room and stores the room ID in the object's R2 metadata. [`src/lib/server/lib/asset-access.ts`](../../src/lib/server/lib/asset-access.ts) then answers 404 to anyone without access to that room, and the response is never cached. Uploads without a room stay public.

### Alternatives Considered

- **A room column on the asset table.** It needs a migration, and the file route would query D1 for public images too.
- **Signed links that expire.** Messages store the asset ID, so every message list would have to sign links again.

## Consequences

- Files sent before this change carry no room and stay readable by link. Setting `room` on those objects would limit them too.
- A new upload that should stay private must pass a room ID to `uploadFile`.
