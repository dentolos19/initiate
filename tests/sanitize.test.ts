import { expect, test } from "bun:test";

import { sanitizeHtml, toPlainText } from "#/lib/sanitize";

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

test("previews show rich text as plain text", () => {
  expect(toPlainText("<h2>Plan</h2><p>Build &amp; ship<br>in <strong>5</strong> &lt; 6 days</p>")).toBe(
    "Plan Build & ship in 5 < 6 days",
  );
  expect(toPlainText("<p>Hi</p><script>steal()</script>")).toBe("Hi");
  expect(toPlainText("Already plain")).toBe("Already plain");
});
