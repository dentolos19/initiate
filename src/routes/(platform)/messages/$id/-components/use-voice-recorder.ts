import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

/** Records a voice message, and always lets go of the microphone, even when the person leaves mid-recording. */
export function useVoiceRecorder(onRecorded: (file: File) => Promise<void>) {
  const recorder = useRef<MediaRecorder>(undefined);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!recording) return;
    const startedAt = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => {
      clearInterval(timer);
      setSeconds(0);
    };
  }, [recording]);

  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
    };
  }, []);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (!isMounted.current) {
        release();
        return;
      }

      const chunks: Blob[] = [];
      const current = new MediaRecorder(stream);
      current.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      current.onstop = () => {
        release();
        if (!isMounted.current) return;
        setRecording(false);
        void onRecorded(new File(chunks, `voice-message-${Date.now()}.webm`, { type: "audio/webm" }));
      };
      current.start();
      recorder.current = current;
      setRecording(true);
    } catch (error) {
      console.error("Failed to start recording.", error);
      toast.error("We couldn't use your microphone. Allow access in your browser, then try again.");
    }
  };

  const stop = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  return { recording, seconds, start, stop };
}
