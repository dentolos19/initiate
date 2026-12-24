import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { callBackend } from "#/lib/client/client.functions";
import { toPlainText } from "#/lib/sanitize";

const endpoints = { organization: "/organization", post: "/community", service: "/service" };
const listing = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  tagline: z.string().nullish(),
  description: z.string().nullish(),
  content: z.string().nullish(),
});

/** Returns what names a listing in its page head, or nothing when it does not exist. The page loads the rest itself. */
export const getListing = createServerFn({ method: "GET" })
  .validator(z.object({ kind: z.enum(["organization", "post", "service"]), id: z.string() }))
  .handler(async ({ data }) => {
    const endpoint = `${endpoints[data.kind]}/${encodeURIComponent(data.id)}`;
    const { body, ok } = await callBackend({ data: { endpoint, method: "GET" } });
    const result = listing.safeParse(body);
    if (!ok || !result.success) return null;

    const { content, description, name, tagline, title } = result.data;
    const text = toPlainText(tagline || description || content || "");
    return {
      title: title ?? name ?? "",
      description: text.length > 160 ? `${text.slice(0, 159).trimEnd()}…` : text,
    };
  });
