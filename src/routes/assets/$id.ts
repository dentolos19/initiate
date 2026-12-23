import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";

import { getAssetHeaders, getAssetId } from "#/lib/assets.server";
import { createAuth } from "#/lib/auth/auth.server";
import { canReadAsset } from "#/lib/server/lib/asset-access";

function canRead(object: R2Object, request: Request) {
  return canReadAsset(env.DATABASE, object, async () => {
    const session = await createAuth(env.DATABASE).api.getSession({ headers: request.headers });
    return session?.user.id;
  });
}

async function head(request: Request) {
  const id = getAssetId(request);
  const object = id && (await env.BUCKET.head(id));
  if (!object || !(await canRead(object, request))) return new Response("Asset not found.", { status: 404 });

  const headers = getAssetHeaders(object, request);
  headers.set("Content-Length", object.size.toString());
  return new Response(null, { headers });
}

function getRange(range: R2Range, size: number) {
  if ("suffix" in range) {
    const length = Math.min(range.suffix, size);
    return { length, offset: size - length };
  }

  const offset = range.offset ?? 0;
  return { length: Math.min(range.length ?? size - offset, size - offset), offset };
}

async function get(request: Request) {
  const id = getAssetId(request);
  const object = id && (await env.BUCKET.get(id, { range: request.headers }));
  if (!object) return new Response("Asset not found.", { status: 404 });
  if (!(await canRead(object, request))) {
    await object.body.cancel();
    return new Response("Asset not found.", { status: 404 });
  }

  const headers = getAssetHeaders(object, request);
  if (!object.range) {
    headers.set("Content-Length", object.size.toString());
    return new Response(object.body, { headers });
  }

  const range = getRange(object.range, object.size);
  headers.set("Content-Length", range.length.toString());
  headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);
  return new Response(object.body, { headers, status: 206 });
}

export const Route = createFileRoute("/assets/$id")({
  server: {
    handlers: {
      GET: ({ request }) => get(request),
      HEAD: ({ request }) => head(request),
    },
  },
});
