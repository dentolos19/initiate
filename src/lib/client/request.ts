export const BACKEND_URL = "/api";

/** The requests every group of API calls is built on. Errors carry the message that the API answered with. */
export type BackendRequests = {
  delete: (endpoint: string) => Promise<unknown>;
  fetch: (info: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  get: (endpoint: string) => Promise<unknown>;
  patch: (endpoint: string, data?: unknown) => Promise<unknown>;
  post: (endpoint: string, data?: unknown) => Promise<unknown>;
  put: (endpoint: string, data?: unknown) => Promise<unknown>;
  upload: (endpoint: string, data: FormData) => Promise<unknown>;
};

/** Writes a query string without the values that are not set. */
export function toQuery(values: Record<string, number | string | undefined>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) if (value !== undefined) params.set(name, String(value));
  return params.toString();
}
