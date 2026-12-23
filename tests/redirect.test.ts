import { expect, test } from "bun:test";

import { getAuthDestination } from "#/lib/auth/redirect";

test("keeps a path on this site", () => {
  expect(getAuthDestination("/manage/orders?tab=all#top")).toBe("/manage/orders?tab=all#top");
});

test.each([
  null,
  "",
  "https://example.com",
  "//example.com",
  "/\\example.com",
  "/\t/example.com",
  "javascript:alert(1)",
])("sends %p home", (redirect) => {
  expect(getAuthDestination(redirect)).toBe("/");
});
