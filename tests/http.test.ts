import { expect, test } from "bun:test";

import { getAssetHeaders, getAssetId } from "#/lib/assets.server";
import { secureResponse } from "#/lib/http.server";

test("adds the security headers and keeps a policy the route already set", async () => {
  const response = secureResponse(
    new Response("Missing", { status: 404, headers: { "Content-Security-Policy": "sandbox" } }),
  );
  expect(response.status).toBe(404);
  expect(await response.text()).toBe("Missing");
  expect(response.headers.get("Content-Security-Policy")).toBe("sandbox");
  expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  expect(response.headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
});

test("static assets send the same headers as the Worker", async () => {
  const [, block] = (await Bun.file("public/_headers").text()).split(/^\/\*\n/m);
  const headers = block
    .split("\n\n")[0]
    .split("\n")
    .map((line) => line.trim().split(/:\s(.*)/));
  expect(Object.fromEntries(headers.map(([name, value]) => [name.toLowerCase(), value]))).toEqual(
    Object.fromEntries(secureResponse(new Response()).headers),
  );
});

function headersFor(contentType: string, url = "https://initiate.test/assets/id") {
  return getAssetHeaders({ httpEtag: "etag", httpMetadata: { contentType } } as R2Object, new Request(url));
}

test("downloads uploads that could run scripts and shows the rest", () => {
  for (const type of [
    "text/html",
    "image/svg+xml",
    "IMAGE/SVG+XML; charset=utf-8",
    "application/xhtml+xml",
    "text/xml",
  ]) {
    const headers = headersFor(type);
    expect(headers.get("Content-Disposition")).toStartWith("attachment");
    expect(headers.get("Content-Security-Policy")).toStartWith("sandbox");
  }
  for (const type of ["image/png", "video/mp4", "audio/webm", "application/pdf"]) {
    const headers = headersFor(type, "https://initiate.test/assets/id?name=a%22b.png");
    expect(headers.get("Content-Disposition")).toBe("inline; filename*=UTF-8''a%22b.png");
    expect(headers.get("Content-Security-Policy")).toBeNull();
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
  }
});

test("rejects malformed asset IDs", () => {
  for (const path of ["%", "..%2Fsecret", "a%2Fb", ""]) {
    expect(getAssetId(new Request(`https://initiate.test/assets/${path}`))).toBeUndefined();
  }
  expect(getAssetId(new Request("https://initiate.test/assets/0f8b-1?name=x"))).toBe("0f8b-1");
});
