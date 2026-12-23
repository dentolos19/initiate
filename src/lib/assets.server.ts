// Types a browser can show without running code from them. Anything else, such as HTML or SVG, could run scripts with the
// session of whoever opens the link, so it downloads instead. An SVG still works as the source of an image.
const INLINE_TYPES = /^(image\/(?!svg)[\w.+-]+|audio\/[\w.+-]+|video\/[\w.+-]+|application\/pdf|text\/plain)$/;

/** Reads the asset ID from an `/assets/<id>` URL, or nothing when it is malformed. */
export function getAssetId(request: Request) {
  try {
    const id = decodeURIComponent(new URL(request.url).pathname.split("/").at(-1) ?? "");
    return id.includes("..") || id.includes("/") ? undefined : id || undefined;
  } catch {
    return undefined;
  }
}

/** The bytes R2 returned for a `Range` request. R2 can list all three keys, with the ones it did not use undefined. */
export function getByteRange(range: R2Range, size: number) {
  if ("suffix" in range && range.suffix !== undefined) {
    const length = Math.min(range.suffix, size);
    return { length, offset: size - length };
  }

  const offset = "offset" in range ? (range.offset ?? 0) : 0;
  const remaining = size - offset;
  const requested = "length" in range ? (range.length ?? remaining) : remaining;
  return { length: Math.min(requested, remaining), offset };
}

export function getAssetHeaders(object: R2Object, request: Request) {
  const type = object.httpMetadata?.contentType ?? object.customMetadata?.type ?? "application/octet-stream";
  const inline = INLINE_TYPES.test(type.split(";")[0].trim().toLowerCase());
  const name = new URL(request.url).searchParams.get("name") ?? object.customMetadata?.name;
  const disposition = inline ? "inline" : "attachment";

  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Content-Disposition": name ? `${disposition}; filename*=UTF-8''${encodeURIComponent(name)}` : disposition,
    "Content-Type": type,
    ETag: object.httpEtag,
    "X-Content-Type-Options": "nosniff",
  });
  // A file shared in a conversation must not stay in a cache that others can read.
  if (object.customMetadata?.room) headers.set("Cache-Control", "private, no-store");
  if (!inline) headers.set("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'");
  return headers;
}
