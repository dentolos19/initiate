import { createFileRoute } from "@tanstack/react-router";
import EmojiPicker, { Theme } from "emoji-picker-react";
import { ArrowLeftIcon, Edit, FileText, Mic, MicOff, MoreVertical, SendIcon, SmilePlus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { toast } from "sonner";
import z from "zod";

import LoadingSpinner from "#/components/loading-spinner";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import useBackend from "#/lib/backend/client";
import { Attachment, Message, messageSchema } from "#/lib/backend/connectors/messages";
import { RealtimeKitRoom } from "#/lib/backend/connectors/realtimekit";
import Link, { useParams, useSearchParams } from "#/lib/navigation";
import { usePrompt } from "#/lib/providers/prompt";
import { useSession } from "#/lib/providers/session";
import { useTheme } from "#/lib/providers/theme";
import { cn } from "#/lib/utils";
import { CallButtons } from "#/routes/_platform/messages/$id/-components/call-buttons";
import { CallInterface } from "#/routes/_platform/messages/$id/-components/call-interface";
import { useMessagesContext } from "#/routes/_platform/messages/-components/messages-context";

import { MessageAttachment } from "./-components/message-attachment";
import { MessageUpload } from "./-components/message-upload";

const messageWrapperSchema = z.object({
  id: z.string().optional(),
  action: z.string().default("send"),
  content: z.string().optional(),
  attachments: z
    .array(
      z.object({
        id: z.string(),
        url: z.string(),
        name: z.string(),
        type: z.string(),
        size: z.number().optional(),
      }),
    )
    .optional(),
  data: messageSchema.optional(),
});

export const Route = createFileRoute("/_platform/messages/$id/")({ component: Page });

function Page() {
  const backend = useBackend();
  const session = useSession();
  const { confirm } = usePrompt();
  const params = useParams();
  const { resolvedTheme } = useTheme();
  const searchParams = useSearchParams();
  const { refreshRooms } = useMessagesContext();

  const id = params.id as string;
  const act = searchParams.get("act") || null;

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [connecting, setConnecting] = useState<boolean>(true);
  const [socket, setSocket] = useState<WebSocket>();

  const [chatName, setChatName] = useState<string>("Unknown Chat");
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState<string>("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);

  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
  const [showMenuForMessage, setShowMenuForMessage] = useState<string | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);

  const [isInCall, setIsInCall] = useState(false);
  const [callType, setCallType] = useState<"voice" | "video">("voice");
  const [realtimeKitRoom, setRealtimeKitRoom] = useState<RealtimeKitRoom | null>(null);

  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);

  function handleAttachment(attachment: Attachment) {
    setAttachments((prev) => [...prev, attachment]);
  }

  function removeAttachment(attachmentId: string) {
    setAttachments((prev) => prev.filter((att) => att.id !== attachmentId));
  }

  function handleStartCall(newCallType: "voice" | "video", newRealtimeKitRoom: RealtimeKitRoom) {
    setCallType(newCallType);
    setRealtimeKitRoom(newRealtimeKitRoom);
    setIsInCall(true);
  }

  function handleEndCall() {
    setIsInCall(false);
    setRealtimeKitRoom(null);
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: "audio/webm" });
        const audioFile = new File([audioBlob], `voice-message-${Date.now()}.webm`, {
          type: "audio/webm",
        });

        try {
          const asset = await backend.assets.uploadFile(audioFile, id);
          const attachment: Attachment = {
            id: asset.id,
            name: asset.name,
            type: asset.type,
            fileType: "audio",
            size: asset.size,
          };
          handleAttachment(attachment);
          toast.success("Voice message recorded successfully");
        } catch (error) {
          console.error("Error uploading voice message:", error);
          toast.error("Failed to upload voice message");
        }

        // Clean up
        stream.getTracks().forEach((track) => track.stop());
        setMediaRecorder(null);
        setRecordingDuration(0);
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);

      // Start duration timer
      const startTime = Date.now();
      const timer = setInterval(() => {
        setRecordingDuration(Date.now() - startTime);
      }, 100);

      // Store original onstop and add timer cleanup
      const originalOnStop = recorder.onstop;
      recorder.onstop = (event) => {
        clearInterval(timer);
        if (originalOnStop) originalOnStop.call(recorder, event);
      };
    } catch (error) {
      console.error("Error starting recording:", error);
      toast.error("Failed to start recording. Please check microphone permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  const handleMicClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleSummarize = async () => {
    setIsSummarizing(true);
    try {
      const result = await backend.messages.getSummary(id);
      setSummary(result.summary);
      toast.success("Chat summary generated successfully");
    } catch (error) {
      console.error("Error generating summary:", error);
      toast.error("Failed to generate chat summary");
    } finally {
      setIsSummarizing(false);
    }
  };

  function handleSubmit() {
    const content = chatInput.trim();

    if (!content && attachments.length === 0) return;

    if (socket && socket.readyState === WebSocket.OPEN) {
      if (selectedMessageId) {
        // Edit existing message
        const data = JSON.stringify({
          id: selectedMessageId,
          action: "edit",
          content,
          attachments,
        });
        socket.send(data);
        setSelectedMessageId(null);
      } else {
        // Send new message
        const data = JSON.stringify({
          action: "send",
          content,
          attachments,
        });
        socket.send(data);
      }
      setChatInput("");
      setAttachments([]);
    } else {
      toast.error("You are not connected to this conversation. Refresh the page to try again.");
    }
  }

  useEffect(() => {
    let active = true;
    let roomSocket: WebSocket | undefined;
    setLoading(true);
    setConnecting(true);
    backend.messages
      .getRoom(id)
      .then((room) => {
        if (!active) return;
        if (act === "organization") {
          const otherUser = room.users?.[0]?.user;
          if (otherUser) {
            setChatName([otherUser.firstName, otherUser.lastName].filter(Boolean).join(" ") || "Unknown User");
          } else {
            setChatName("Unknown User");
          }
        } else {
          const userParticipants = room.users?.filter((user) => user.user.id !== session.user?.id);
          const otherUser = userParticipants?.[0]?.user;
          if (otherUser) {
            setChatName([otherUser.firstName, otherUser.lastName].filter(Boolean).join(" ") || "Unknown User");
          } else {
            const otherOrganization = room.organizations?.[0].organization;
            if (otherOrganization) {
              setChatName(otherOrganization.name || "Unknown Organization");
            }
          }
        }

        setChatMessages(room.messages || []);
      })
      .then(() => {
        if (!active) return;
        const socket = backend.messages.connectRoom(id);
        roomSocket = socket;
        setSocket(socket);

        socket.addEventListener("open", () => {
          if (!active) return;
          setConnecting(false);
        });

        socket.addEventListener("close", () => {
          if (!active) return;
          setConnecting(false);
          setSocket(undefined);
        });

        socket.addEventListener("error", (error) => {
          if (!active) return;
          console.error("An error had occurred during socket connection.", error);
          toast.error("The connection to this conversation failed.");
          setConnecting(false);
        });

        socket.addEventListener("message", (event) => {
          if (!active) return;
          const data = JSON.parse(event.data);

          const { success: errorParsed, data: errorData } = z.object({ error: z.string() }).safeParse(data);

          if (errorParsed) {
            toast.error(errorData.error);
            return;
          }

          const { success: messageParsed, data: messageData } = messageWrapperSchema.safeParse(data);

          if (!messageParsed) {
            console.error("Message parsing failed:", messageWrapperSchema.safeParse(data).error);
            toast.error("Received an invalid message format.");
            return;
          }

          if (messageData.action === "send" && messageData.data) {
            setChatMessages((previous) => {
              const messageExists = previous.some((msg) => msg.id === messageData.data!.id);
              if (messageExists) return previous;
              return [...previous, messageData.data!];
            });

            // Notify the layout to refresh room list
            refreshRooms();
          } else if (messageData.action === "edit" && messageData.data) {
            setChatMessages((previous) => {
              return previous.map((msg) => {
                if (msg.id === messageData.data!.id) {
                  return {
                    ...msg,
                    content: messageData.data!.content,
                    attachments: messageData.data!.attachments || [],
                    updatedAt: new Date().toISOString(),
                  };
                }
                return msg;
              });
            });

            // Notify the layout to refresh room list for edited messages too
            refreshRooms();
          } else if (messageData.action === "delete") {
            setChatMessages((previous) => {
              return previous.filter((msg) => msg.id !== messageData.id);
            });

            // Notify the layout to refresh room list
            refreshRooms();
          } else {
            toast.error("No action.");
          }
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Failed to load the conversation:", error);
        toast.error("Failed to load the conversation.");
        setConnecting(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      roomSocket?.close();
      setSocket(undefined);
    };
  }, [id, act, session.user?.id, backend.messages, refreshRooms]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleEditMessage = (messageId: string, currentContent: string | null | undefined) => {
    setChatInput(currentContent || "");
    setSelectedMessageId(messageId);
    setShowMenuForMessage(null);
  };

  const handleDeleteMessage = async (messageId: string) => {
    setShowMenuForMessage(null);
    if (!(await confirm("It disappears for everyone in this conversation.", "Delete Message?", "Delete"))) return;
    if (socket && socket.readyState === WebSocket.OPEN) {
      const data = JSON.stringify({
        id: messageId,
        action: "delete",
      });
      socket.send(data);
    }
  };

  // Find the content of the message being edited
  const editingOriginal = selectedMessageId ? chatMessages.find((msg) => msg.id === selectedMessageId)?.content : "";

  if (loading || connecting) {
    return (
      <div className={"my-20"}>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={"flex size-full flex-col"}>
      {/* Header - Hidden during calls */}
      {!isInCall && (
        <header className={"flex h-16 items-center justify-between border-b bg-secondary px-4"}>
          <div className="flex min-w-0 items-center gap-2">
            <Button asChild className="size-10 md:hidden" size="icon" variant="ghost">
              <Link aria-label="Back to Messages" href="/messages">
                <ArrowLeftIcon />
              </Link>
            </Button>
            <h1 className="truncate font-bold">{chatName}</h1>
          </div>
          <CallButtons roomId={id} onCallStart={handleStartCall} disabled={connecting || !socket} />
        </header>
      )}

      {/* Call Interface or Messages */}
      {isInCall && realtimeKitRoom ? (
        <div className={"flex-1"}>
          <CallInterface roomId={id} callType={callType} realtimeKitRoom={realtimeKitRoom} onCallEnd={handleEndCall} />
        </div>
      ) : (
        <>
          {/* Messages */}
          <div className={"flex min-h-0 flex-1 flex-col space-y-2 overflow-y-auto px-4 py-3"}>
            {chatMessages.map((msg) => {
              const fromMe = msg.userId === session.user?.id;
              const isActive = showMenuForMessage === msg.id;
              const hasContent = msg.content && msg.content.trim();
              const hasAttachments = msg.attachments && msg.attachments.length > 0;

              return (
                <div
                  key={msg.id}
                  className={`relative flex w-full flex-col space-y-2 ${fromMe ? "items-end" : "items-start"} ${isActive ? "z-50" : ""}`}
                  onMouseEnter={() => fromMe && setHoveredMessageId(msg.id)}
                  onMouseLeave={() => {
                    setHoveredMessageId(null);
                    if (isActive) return;
                  }}
                >
                  {/* Text content bubble */}
                  {hasContent && (
                    <div
                      className={[
                        "relative w-max max-w-[min(500px,85%)] rounded-lg p-3 break-words whitespace-normal",
                        fromMe ? "bg-primary text-primary-foreground" : "bg-muted",
                      ].join(" ")}
                    >
                      <div>{msg.content}</div>

                      {/* Show timestamp only if there are no attachments */}
                      {!hasAttachments && (
                        <span
                          className={cn("text-xs", fromMe ? "text-primary-foreground/90" : "text-muted-foreground")}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}

                      {/* Show menu button only if this is the only component (no attachments) */}
                      {fromMe && !hasAttachments && (hoveredMessageId === msg.id || isActive) && (
                        <div className="absolute top-1/2 -left-10.5 -translate-y-1/2 transform">
                          <Button
                            aria-expanded={isActive}
                            aria-label="Message Options"
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-muted"
                            onClick={() => setShowMenuForMessage(isActive ? null : msg.id)}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>

                          {isActive && (
                            <div className="absolute top-full right-0 z-50 mt-1 w-40 rounded-md border border-border bg-background shadow-lg">
                              <div className="py-1">
                                <button
                                  className="flex w-full items-center px-3 py-2 text-sm transition-colors hover:bg-muted"
                                  onClick={() => handleEditMessage(msg.id, msg.content)}
                                >
                                  <Edit className="mr-2 h-4 w-4" /> Edit
                                </button>
                                <button
                                  className="flex w-full items-center px-3 py-2 text-sm text-destructive transition-colors hover:bg-muted"
                                  onClick={() => handleDeleteMessage(msg.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Attachments */}
                  {hasAttachments && (
                    <div className={`space-y-2 ${fromMe ? "items-end" : "items-start"} relative flex flex-col`}>
                      {msg.attachments!.map((attachment) => (
                        <MessageAttachment key={attachment.id} attachment={attachment} />
                      ))}

                      {/* Show timestamp on attachments */}
                      <span className="text-xs text-muted-foreground">
                        {new Date(msg.createdAt).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>

                      {/* Show menu button for all messages with attachments */}
                      {fromMe && (hoveredMessageId === msg.id || isActive) && (
                        <div className="absolute top-1/2 -left-10.5 -translate-y-1/2 transform">
                          <Button
                            aria-expanded={isActive}
                            aria-label="Message Options"
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-muted"
                            onClick={() => setShowMenuForMessage(isActive ? null : msg.id)}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>

                          {isActive && (
                            <div className="absolute top-full right-0 z-50 mt-1 w-40 rounded-md border border-border bg-background shadow-lg">
                              <div className="py-1">
                                {/* Show edit option only if there's text content */}
                                {hasContent && (
                                  <button
                                    className="flex w-full items-center px-3 py-2 text-sm transition-colors hover:bg-muted"
                                    onClick={() => handleEditMessage(msg.id, msg.content)}
                                  >
                                    <Edit className="mr-2 h-4 w-4" /> Edit
                                  </button>
                                )}
                                <button
                                  className="flex w-full items-center px-3 py-2 text-sm text-destructive transition-colors hover:bg-muted"
                                  onClick={() => handleDeleteMessage(msg.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Scroll target */}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <footer className={"flex flex-col space-y-1 border-t px-4"}>
            {selectedMessageId && (
              <div className="flex items-center space-x-2 px-3 py-2">
                <h3 className="text-sm font-semibold">Editing message:</h3>
                <span className="flex-1 truncate text-sm text-muted-foreground">{editingOriginal}</span>
                <Button
                  aria-label="Cancel Editing"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setSelectedMessageId(null);
                    setChatInput("");
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            {/* Attachment Preview */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 rounded-lg bg-muted/50 p-3">
                {attachments.map((attachment) => (
                  <div key={attachment.id} className="relative">
                    <MessageAttachment attachment={attachment} />
                    <Button
                      aria-label={`Remove ${attachment.name}`}
                      variant="destructive"
                      size="sm"
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                      onClick={() => removeAttachment(attachment.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit();
              }}
              className={"flex items-center gap-2 py-3 max-sm:flex-wrap"}
            >
              <Popover>
                <PopoverTrigger asChild>
                  <Button aria-label="Add Emoji" type="button" variant="ghost" size="icon">
                    <SmilePlus />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full">
                  <EmojiPicker
                    onEmojiClick={(emoji) => setChatInput((prev) => prev + emoji.emoji)}
                    theme={resolvedTheme === "dark" ? Theme.DARK : Theme.LIGHT}
                  />
                </PopoverContent>
              </Popover>

              <MessageUpload roomId={id} onUpload={handleAttachment} variant="image" />
              <MessageUpload roomId={id} onUpload={handleAttachment} variant="file" />

              <Button
                aria-label="Summarize Chat"
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleSummarize}
                disabled={isSummarizing || chatMessages.length === 0}
                title="Summarize Chat"
              >
                <FileText className={isSummarizing ? "animate-spin motion-reduce:animate-none" : ""} />
              </Button>

              <Input
                aria-label="Message"
                name="message"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Send a message…"
                className="flex-1 max-sm:order-first max-sm:basis-full"
              />

              {isRecording && (
                <div className="flex items-center gap-2 text-red-500">
                  <div className="h-2 w-2 animate-pulse rounded-full bg-red-500 motion-reduce:animate-none" />
                  <span className="font-mono text-sm">{Math.floor(recordingDuration / 1000)}s</span>
                </div>
              )}

              <Button
                aria-label={isRecording ? "Stop Recording" : "Start Recording"}
                type="button"
                variant={isRecording ? "destructive" : "ghost"}
                size="icon"
                onClick={handleMicClick}
                className={isRecording ? "animate-pulse motion-reduce:animate-none" : ""}
              >
                {isRecording ? <MicOff /> : <Mic />}
              </Button>

              <Button
                aria-label="Send Message"
                type="submit"
                size="icon"
                disabled={!chatInput.trim() && attachments.length === 0}
              >
                <SendIcon />
              </Button>
            </form>

            {/* Summary Display */}
            {summary && (
              <div className="m-2 rounded-lg border bg-muted/50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <FileText className="h-4 w-4" />
                    Chat Summary
                  </h3>
                  <Button aria-label="Close Summary" variant="ghost" size="sm" onClick={() => setSummary(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="text-sm">
                  <Markdown>{summary}</Markdown>
                </div>
              </div>
            )}
          </footer>
        </>
      )}
    </div>
  );
}
