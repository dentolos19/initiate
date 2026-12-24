import { z } from "zod";

import type { BackendRequests } from "#/lib/client/request";

export const realtimeKitRoomSchema = z.object({
  meetingId: z.string(),
  authToken: z.string(),
  room: z.object({
    name: z.string(),
    enableVideo: z.boolean(),
  }),
});

export const realtimeKitCallHistorySchema = z.object({
  calls: z.array(
    z.object({
      id: z.string(),
      roomId: z.string(),
      messageRoomId: z.string().nullable(),
      initiatorId: z.string(),
      type: z.enum(["MISSED", "ACCEPTED"]),
      callType: z.enum(["VOICE", "VIDEO"]),
      startedAt: z.string(),
      endedAt: z.string().nullable(),
      createdAt: z.string(),
      updatedAt: z.string(),
      initiator: z.object({
        id: z.string(),
        firstName: z.string(),
        lastName: z.string().nullable(),
        imageUrl: z.string().nullable(),
      }),
      participants: z.array(
        z.object({
          id: z.string(),
          callId: z.string(),
          userId: z.string(),
          joinedAt: z.string(),
          leftAt: z.string().nullable(),
          user: z.object({
            id: z.string(),
            firstName: z.string(),
            lastName: z.string().nullable(),
            imageUrl: z.string().nullable(),
          }),
        }),
      ),
    }),
  ),
});

export type RealtimeKitRoom = z.infer<typeof realtimeKitRoomSchema>;
export type RealtimeKitCallHistory = z.infer<typeof realtimeKitCallHistorySchema>;

export default function createRealtimekitClient(requests: BackendRequests) {
  return {
    startCall: async (messageRoomId: string, enableVideo: boolean) =>
      realtimeKitRoomSchema.parse(await requests.post("/realtimekit/rooms", { enableVideo, messageRoomId })),

    leaveCall: (meetingId: string) => requests.post(`/realtimekit/rooms/${meetingId}/leave`),

    getCallHistory: async () => realtimeKitCallHistorySchema.parse(await requests.get("/realtimekit/calls/history")),
  };
}
