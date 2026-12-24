import createAdminClient from "#/lib/client/admin";
import createAiClient from "#/lib/client/ai";
import createAssetsClient from "#/lib/client/assets";
import { callBackend } from "#/lib/client/client.functions";
import createCommunityClient from "#/lib/client/community";
import createDashboardClient from "#/lib/client/dashboard";
import createEmailClient from "#/lib/client/email";
import createMarketClient from "#/lib/client/market";
import createMessagesClient from "#/lib/client/messages";
import createNotificationsClient from "#/lib/client/notifications";
import createOrdersClient from "#/lib/client/orders";
import createOrganizationClient from "#/lib/client/organization";
import createPaymentsClient from "#/lib/client/payments";
import createRealtimekitClient from "#/lib/client/realtimekit";
import { BACKEND_URL, type BackendRequests } from "#/lib/client/request";
import createResourcesClient from "#/lib/client/resources";
import createServiceClient from "#/lib/client/service";
import createUserClient from "#/lib/client/user";

async function fetchWithRetry(info: RequestInfo | URL, init: RequestInit) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(info, init);
    } catch (error) {
      console.warn(`Request failed on attempt ${attempt}.`, error);
      if (attempt === 3) throw error;
    }
  }
}

function createRequests(organizationId?: string | null): BackendRequests {
  async function call(endpoint: string, method: "DELETE" | "GET" | "PATCH" | "POST" | "PUT", body?: unknown) {
    const response = await callBackend({
      data: { body, endpoint, method, organizationId: organizationId ?? undefined },
    });
    if (!response.ok) {
      const error = response.body as { message?: string } | null;
      throw new Error(error?.message || "Failed to request from the server.");
    }
    return response.body;
  }

  const send: BackendRequests["fetch"] = (info, init) =>
    fetchWithRetry(info, {
      ...init,
      headers: { ...init?.headers, ...(organizationId && { "X-Organization-ID": organizationId }) },
    });

  return {
    delete: (endpoint) => call(endpoint, "DELETE"),
    fetch: send,
    get: (endpoint) => call(endpoint, "GET"),
    patch: (endpoint, data) => call(endpoint, "PATCH", data),
    post: (endpoint, data) => call(endpoint, "POST", data),
    put: (endpoint, data) => call(endpoint, "PUT", data),
    // Server functions would buffer the whole file, so uploads go straight to the API.
    async upload(endpoint, data) {
      const response = await send(`${BACKEND_URL}${endpoint}`, { body: data, method: "POST" });
      const result: unknown = await response.json().catch(() => null);
      if (response.ok) return result;
      throw new Error((result as { message?: string } | null)?.message || "Failed to request from the server.");
    },
  };
}

/** Creates the typed API client for one organization, or for the person alone. */
export function createClient(organizationId?: string | null) {
  const requests = createRequests(organizationId);
  return {
    fetch: requests.fetch,
    admin: createAdminClient(requests),
    ai: createAiClient(requests),
    assets: createAssetsClient(requests),
    community: createCommunityClient(requests),
    dashboard: createDashboardClient(requests),
    email: createEmailClient(requests),
    market: createMarketClient(requests),
    messages: createMessagesClient(requests),
    notifications: createNotificationsClient(requests),
    orders: createOrdersClient(requests),
    organization: createOrganizationClient(requests),
    payments: createPaymentsClient(requests),
    realtimekit: createRealtimekitClient(requests),
    resources: createResourcesClient(requests),
    service: createServiceClient(requests),
    user: createUserClient(requests),
  };
}
