import z from "zod";

import type { BackendRequests } from "#/lib/client/request";

const assetSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.number(),
  hash: z.string(),
  url: z.string(),
  accessedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});

export type Asset = z.infer<typeof assetSchema>;

export default function createAssetsClient(requests: BackendRequests) {
  return {
    /** Uploads a file. Anyone with its link can open it, unless a room limits it to the participants of a conversation. */
    uploadFile: async (file: File, roomId?: string): Promise<Asset> => {
      const formData = new FormData();
      formData.append("file", file);
      if (roomId) formData.append("roomId", roomId);
      const response = await requests.upload("/assets", formData);
      return assetSchema.parse(response);
    },
  };
}
