import { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_APP_TOKEN, REALTIMEKIT_APP_ID } from "#/lib/server/environment.js";

type ApiResult<T> = {
  success: boolean;
  data: T;
  errors?: Array<{ message: string }>;
};

const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/realtime/kit/${REALTIMEKIT_APP_ID}`;

export async function realtimeKitRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    signal: AbortSignal.timeout(15_000),
    headers: {
      Authorization: `Bearer ${CLOUDFLARE_APP_TOKEN}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const result = (await response.json().catch(() => null)) as ApiResult<T> | null;

  if (!response.ok || !result?.success) {
    throw new Error(`RealtimeKit request failed (${response.status}): ${result?.errors?.[0]?.message ?? "no details"}`);
  }

  return result.data;
}
