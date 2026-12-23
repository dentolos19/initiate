// Calls and voice messages need the camera and microphone, and calls can share the screen.
const SECURITY_HEADERS = {
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  "Permissions-Policy": "camera=(self), display-capture=(self), geolocation=(), microphone=(self), payment=(), usb=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
};

/** An error whose message is safe to show to the client. */
export class HttpError extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 500 | 502 | 503,
    message: string,
  ) {
    super(message);
  }
}

// Route-specific policies, such as sandboxed uploads, take precedence over the defaults.
export function secureResponse(response: Response) {
  if (response.status === 101) return response;
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) if (!headers.has(name)) headers.set(name, value);
  return new Response(response.body, { headers, status: response.status, statusText: response.statusText });
}

/** Logs a failure without its message when that holds query parameters, such as an email address. */
export function logError(event: string, error: unknown, details?: Record<string, unknown>) {
  const source = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  const message = source instanceof Error && !source.message.startsWith("Failed query") ? source.message : undefined;
  console.error(
    JSON.stringify({ event, message, name: source instanceof Error ? source.name : typeof source, ...details }),
  );
}
