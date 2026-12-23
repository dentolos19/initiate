import { describe, expect, test } from "bun:test";

import { limitAuthRequest } from "#/lib/rate-limit.server";

function request(path: string, init: { ip?: string; method?: string } = {}) {
  const { ip = "203.0.113.7", method = "POST" } = init;
  return new Request(`https://initiate.dennise.me/api/auth${path}`, {
    headers: ip ? { "cf-connecting-ip": ip } : {},
    method,
  });
}

function limiter(success: boolean) {
  const keys: string[] = [];
  return {
    keys,
    limit: async ({ key }: { key: string }) => {
      keys.push(key);
      return { success };
    },
  };
}

describe("limitAuthRequest", () => {
  test("returns 429 for a limited IP on credential endpoints", async () => {
    for (const path of [
      "/sign-in/email",
      "/sign-up/email",
      "/request-password-reset",
      "/reset-password",
      "/change-password",
    ]) {
      const counter = limiter(false);
      const response = await limitAuthRequest(request(path), counter);
      expect(response?.status).toBe(429);
      expect(response?.headers.get("Retry-After")).toBe("60");
      expect(counter.keys).toEqual(["203.0.113.7"]);
    }
  });

  test("allows requests under the limit", async () => {
    expect(await limitAuthRequest(request("/sign-in/email"), limiter(true))).toBeUndefined();
  });

  test("ignores other endpoints and methods", async () => {
    const counter = limiter(false);
    expect(await limitAuthRequest(request("/get-session"), counter)).toBeUndefined();
    expect(await limitAuthRequest(request("/sign-in/email", { method: "GET" }), counter)).toBeUndefined();
    expect(counter.keys).toEqual([]);
  });

  test("does nothing without a limiter or a client IP", async () => {
    expect(await limitAuthRequest(request("/sign-in/email"))).toBeUndefined();
    expect(await limitAuthRequest(request("/sign-in/email", { ip: "" }), limiter(false))).toBeUndefined();
  });

  test("allows requests when the limiter fails", async () => {
    const broken = {
      limit: async () => {
        throw new Error("Unavailable.");
      },
    };
    expect(await limitAuthRequest(request("/sign-in/email"), broken)).toBeUndefined();
  });
});
