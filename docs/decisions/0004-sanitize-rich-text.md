# 0004. Sanitize Rich Text Before Rendering

- Status: Accepted
- Date: 2026-12-20

## Context

Community posts, proposals, and organization and service descriptions are HTML from the rich text editor, and notifications carry HTML content. `RichViewer` and the notification dialog rendered that HTML with `dangerouslySetInnerHTML` as stored, so a crafted post could run scripts in every reader's session. Semgrep reported both when `just secure` was added.

## Decision

Render stored HTML only through `sanitizeHtml` in [`src/lib/sanitize.ts`](../../src/lib/sanitize.ts), built on [`xss`](https://github.com/leizongmin/js-xss), the sanitizer Denizen uses. It keeps the default formatting tags and the editor's YouTube embeds, allows frames only from `youtube.com/embed` and `youtube-nocookie.com/embed`, and drops scripts, styles, event handlers, and unsafe URLs. Both call sites carry a `nosemgrep` comment that names the sanitizer.

### Alternatives Considered

- **Suppress the findings.** The content is user input, so the findings are real.
- **DOMPurify.** It needs a DOM, which the Worker's server rendering does not have without another dependency.
- **Sanitize on write.** Stored posts would stay unsafe, and every write path would need the same check.

## Consequences

- Inline styles and tags outside the allowlist no longer render in posts or notifications.
- New rich text views must call `sanitizeHtml`; [`tests/sanitize.test.ts`](../../tests/sanitize.test.ts) covers the allowlist.
