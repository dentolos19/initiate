import { useRealtimeKitClient } from "@cloudflare/realtimekit-react";
import { RtkMeeting } from "@cloudflare/realtimekit-react-ui";
import { Loader2, LogOut } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import useBackend from "#/lib/backend/client";
import type { RealtimeKitRoom } from "#/lib/backend/connectors/realtimekit";

interface CallInterfaceProps {
  roomId: string;
  callType: "voice" | "video";
  realtimeKitRoom: RealtimeKitRoom;
  onCallEnd: () => void;
}

export function CallInterface({ callType, realtimeKitRoom, onCallEnd }: CallInterfaceProps) {
  const backend = useBackend();
  const [meeting, initMeeting] = useRealtimeKitClient();
  const [isJoined, setIsJoined] = useState(false);
  const hasEnded = useRef(false);

  useEffect(() => {
    void initMeeting({
      authToken: realtimeKitRoom.authToken,
      defaults: {
        audio: true,
        video: callType === "video",
      },
    });
  }, [callType, initMeeting, realtimeKitRoom.authToken]);

  // Runs once per call, however the person leaves: the meeting's own button, this one's, or by opening another page.
  const endCall = useCallback(() => {
    if (hasEnded.current) return;
    hasEnded.current = true;
    onCallEnd();
    backend.realtimekit.leaveRoom(realtimeKitRoom.meetingId).then(
      () => toast.success("Left call"),
      (error) => {
        console.error(error);
        toast.error("Could not leave the call cleanly");
      },
    );
  }, [backend, onCallEnd, realtimeKitRoom.meetingId]);

  const endCallRef = useRef(endCall);
  useEffect(() => {
    endCallRef.current = endCall;
  }, [endCall]);

  useEffect(() => {
    if (!meeting) return;
    const handleRoomJoined = () => setIsJoined(true);
    const handleRoomLeft = ({ state }: { state: string }) => {
      // The meeting reconnects by itself after a lost connection. Until it does, show the button to give up.
      if (state === "disconnected" || state === "failed") setIsJoined(false);
      else endCallRef.current();
    };
    meeting.self.on("roomJoined", handleRoomJoined);
    meeting.self.on("roomLeft", handleRoomLeft);
    return () => {
      meeting.self.removeListener("roomJoined", handleRoomJoined);
      meeting.self.removeListener("roomLeft", handleRoomLeft);
      // Fails when the person never joined or has already left, which needs no handling
      meeting.leave().catch(() => {});
      endCallRef.current();
    };
  }, [meeting]);

  if (!meeting) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-4 text-center">
        <Loader2 aria-hidden="true" className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none" />
        <p role="status">Connecting to the call…</p>
        <Button variant="outline" onClick={endCall}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100dvh-4rem-var(--concept-notice-height))] overflow-hidden bg-background">
      <RtkMeeting className="size-full" meeting={meeting} mode="fill" showSetupScreen />
      {/* The meeting has its own leave button while connected, but its setup screen has no way back. */}
      {!isJoined && (
        <Button className="absolute top-4 right-4 z-50 shadow-lg" variant="destructive" onClick={endCall}>
          <LogOut />
          Leave
        </Button>
      )}
    </div>
  );
}
