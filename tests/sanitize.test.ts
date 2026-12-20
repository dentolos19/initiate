import { expect, test } from "bun:test";

import { sanitizeHtml } from "#/lib/sanitize";

test("rich text keeps formatting and YouTube embeds while removing scripts and handlers", () => {
  const html = sanitizeHtml(
    '<p onclick="steal()"><strong>Hi</strong><script>steal()</script></p><a href="javascript:steal()">Link</a>' +
      '<div data-youtube-video><iframe src="https://www.youtube-nocookie.com/embed/abc" allowfullscreen></iframe></div>' +
      '<iframe src="https://example.com/frame"></iframe>',
  );
  expect(html).toContain("<strong>Hi</strong>");
  expect(html).toContain('src="https://www.youtube-nocookie.com/embed/abc"');
  expect(html).not.toContain("steal()");
  expect(html).not.toContain("example.com");
});
