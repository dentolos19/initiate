import type { BackendRequests } from "#/lib/client/request";
import { resourceDocumentationSchema, resourceGrantSchema } from "#/lib/client/schema";

export default function createResourcesClient(requests: BackendRequests) {
  return {
    getDocumentation: async () =>
      resourceDocumentationSchema.array().parse(await requests.get("/resources/documentation")),

    getGrants: async () => resourceGrantSchema.array().parse(await requests.get("/resources/grants")),

    // Only administrators can change resources.

    createDocumentation: (data: Record<string, unknown>) => requests.post("/resources/documentation", data),

    createGrant: (data: Record<string, unknown>) => requests.post("/resources/grants", data),

    updateDocumentation: (id: string, data: Record<string, unknown>) =>
      requests.put(`/resources/documentation/${id}`, data),

    updateGrant: (id: string, data: Record<string, unknown>) => requests.put(`/resources/grants/${id}`, data),

    deleteDocumentation: (id: string) => requests.delete(`/resources/documentation/${id}`),

    deleteGrant: (id: string) => requests.delete(`/resources/grants/${id}`),
  };
}
