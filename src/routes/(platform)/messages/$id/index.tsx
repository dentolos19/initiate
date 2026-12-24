import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftIcon, SparklesIcon, XIcon } from "lucide-react";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { toast } from "sonner";
import z from "zod";

import PathLink from "#/components/path-link";
import { usePrompt } from "#/components/providers/prompt";
import { useSession } from "#/components/providers/session";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Skeleton } from "#/components/ui/skeleton";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/hooks/use-backend";
import useSearchParams from "#/hooks/use-search-params";
import { Attachment, Message, MessageRoom, messageSchema } from "#/lib/client/messages";
import { RealtimeKitRoom } from "#/lib/client/realtimekit";
import { useMessagesContext } from "#/routes/(platform)/messages/-components/messages-context";
import { formatDay, getFullName, getRoomPeer } from "#/routes/(platform)/messages/-components/rooms";

import { CallButtons } from "./-components/call-buttons";
import { CallInterface } from "./-components/call-interface";
import { MessageComposer } from "./-components/message-composer";
import { MessageItem } from "./-components/message-item";

const eventSchema = z.object({
  action: z.enum(["delete", "edit", "send"]),
  data: messageSchema.optional(),
  id: z.string().optional(),
});

export const Route = createFileRoute("/(platform)/messages/$id/")({ component: Page });

function Page() {
  const { id } = Route.useParams();
  const searchParams = useSearchParams();
  // A new room starts from nothing, so an unsent message or an open call never moves to another conversation.
  return (
    <Conversation
      key={id}
      context={searchParams.get("act") === "organization" ? "organization" : "personal"}
      roomId={id}
    />
  );
}

function Conversation({ context, roomId }: { context: "organization" | "personal"; roomId: string }) {
  const backend = useBackend();
  const session = useSession();
  const { confirm } = usePrompt();
  const { refreshRooms } = useMessagesContext();

  const list = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);

  const [attempt, setAttempt] = useState(0);
  const [call, setCall] = useState<{ room: RealtimeKitRoom; type: "voice" | "video" }>();
  const [editing, setEditing] = useState<Message>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [room, setRoom] = useState<MessageRoom>();
  const [socket, setSocket] = useState<WebSocket>();
  const [status, setStatus] = useState<"closed" | "connecting" | "failed" | "open">("connecting");
  const [summarizing, setSummarizing] = useState(false);
  const [summary, setSummary] = useState<string>();

  const userId = session.user?.id;

  useEffect(() => {
    let active = true;
    let connection: WebSocket | undefined;
    setStatus("connecting");

    const handleEvent = (event: MessageEvent<string>) => {
      const payload: unknown = JSON.parse(event.data);
      const failure = z.object({ error: z.string() }).safeParse(payload);
      if (failure.success) {
        toast.error(failure.data.error);
        return;
      }

      const parsed = eventSchema.safeParse(payload);
      if (!parsed.success) {
        console.error("Received an invalid message.", parsed.error);
        return;
      }

      const { action, data, id } = parsed.data;
      setMessages((current) => {
        if (action === "delete") return current.filter((message) => message.id !== id);
        if (!data) return current;
        if (action === "edit") return current.map((message) => (message.id === data.id ? data : message));
        return current.some((message) => message.id === data.id) ? current : [...current, data];
      });
      refreshRooms();
    };

    backend.messages
      .getRoom(roomId)
      .then((found) => {
        if (!active) return;
        setRoom(found);
        setMessages(found.messages ?? []);

        connection = backend.messages.connectRoom(roomId);
        connection.addEventListener("open", () => active && setStatus("open"));
        connection.addEventListener("close", () => active && setStatus("closed"));
        connection.addEventListener("message", (event) => active && handleEvent(event));
        setSocket(connection);
      })
      .catch((error: unknown) => {
        console.error("Failed to load the conversation:", error);
        if (active) setStatus("failed");
      });

    return () => {
      active = false;
      connection?.close();
      setSocket(undefined);
    };
  }, [attempt, backend.messages, refreshRooms, roomId]);

  // Opens at the newest message at once, then slides to each new one.
  const lastId = messages.at(-1)?.id;
  const inCall = Boolean(call);
  useLayoutEffect(() => {
    if (!lastId || !list.current) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current.scrollTo({
      behavior: hasScrolled.current && !reduceMotion ? "smooth" : "instant",
      top: list.current.scrollHeight,
    });
    hasScrolled.current = true;
  }, [inCall, lastId]);

  const retry = () => setAttempt((value) => value + 1);

  const send = (payload: object) => {
    if (socket?.readyState !== WebSocket.OPEN) {
      toast.error("You're not connected. Reconnect, then try again.");
      return false;
    }
    socket.send(JSON.stringify(payload));
    return true;
  };

  const handleSend = (content: string, attachments: Attachment[]) => {
    if (!editing) return send({ action: "send", attachments, content });
    const sent = send({ action: "edit", attachments: editing.attachments, content, id: editing.id });
    if (sent) setEditing(undefined);
    return sent;
  };

  const handleDelete = async (message: Message) => {
    if (await confirm("It disappears for everyone in this conversation.", "Delete Message?", "Delete")) {
      send({ action: "delete", id: message.id });
    }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      setSummary((await backend.messages.getSummary(roomId)).summary);
    } catch (error) {
      console.error("Failed to summarize the conversation.", error);
      toast.error("We couldn't summarize this conversation. Try again.");
    } finally {
      setSummarizing(false);
    }
  };

  if (!room) {
    if (status === "failed") {
      return (
        <Empty
          className={"m-auto"}
          description={"It may have been removed, or you may not be part of it."}
          page
          title={"We couldn't open this conversation."}
        >
          <Button onClick={retry}>Try Again</Button>
          <Button asChild variant={"outline"}>
            <Link to="/messages">All Messages</Link>
          </Button>
        </Empty>
      );
    }
    return (
      <div aria-label={"Loading Conversation"} className={"flex h-full flex-col"} role={"status"}>
        <div className={"flex h-16 shrink-0 items-center gap-3 border-b px-4"}>
          <Skeleton className={"size-9 rounded-full"} />
          <Skeleton className={"h-4 w-32"} />
        </div>
        <div className={"flex flex-1 flex-col justify-end gap-4 p-4"}>
          <Skeleton className={"h-10 w-3/5"} />
          <Skeleton className={"h-10 w-2/5 self-end"} />
          <Skeleton className={"h-16 w-1/2"} />
        </div>
      </div>
    );
  }

  if (call) {
    return (
      <CallInterface
        callType={call.type}
        realtimeKitRoom={call.room}
        roomId={roomId}
        onCallEnd={() => setCall(undefined)}
      />
    );
  }

  const peer = getRoomPeer(room, context, userId);
  const hasOrganization = Boolean(room.organizations?.length);

  return (
    <div className={"flex size-full flex-col"}>
      <header className={"flex h-16 shrink-0 items-center gap-1 border-b px-2 sm:px-4"}>
        <Button asChild className={"md:hidden"} size={"icon"} variant={"ghost"}>
          <PathLink
            aria-label={"Back to Messages"}
            href={context === "organization" ? "/messages?context=organization" : "/messages"}
          >
            <ArrowLeftIcon />
          </PathLink>
        </Button>
        <Avatar className={"size-9 max-sm:hidden"}>
          <ImageWrapper avatar src={peer.imageUrl} />
          <AvatarFallback>{peer.name.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <h1 className={"min-w-0 flex-1 truncate px-2 font-semibold"}>{peer.name}</h1>
        <Button
          aria-label={"Summarize Conversation"}
          disabled={summarizing || messages.length === 0}
          size={"icon"}
          title={"Summarize Conversation"}
          variant={"ghost"}
          onClick={handleSummarize}
        >
          <SparklesIcon className={summarizing ? "animate-pulse motion-reduce:animate-none" : undefined} />
        </Button>
        <CallButtons
          disabled={status !== "open"}
          roomId={roomId}
          onCallStart={(type, callRoom) => setCall({ room: callRoom, type })}
        />
      </header>

      {(status === "closed" || status === "failed") && (
        <div
          className={"flex shrink-0 items-center justify-between gap-3 border-b bg-muted px-4 py-2 text-sm"}
          role={"alert"}
        >
          You're disconnected. New messages won't appear.
          <Button size={"sm"} variant={"outline"} onClick={retry}>
            Reconnect
          </Button>
        </div>
      )}

      {summary && (
        <section
          aria-labelledby={"summary-title"}
          className={"max-h-[40%] shrink-0 overflow-y-auto border-b bg-muted/50"}
        >
          <div className={"flex items-center justify-between py-1 pr-2 pl-4"}>
            <h2 id={"summary-title"} className={"text-sm font-semibold"}>
              Summary by AI
            </h2>
            <Button aria-label={"Close Summary"} size={"icon"} variant={"ghost"} onClick={() => setSummary(undefined)}>
              <XIcon />
            </Button>
          </div>
          <div className={"prose prose-sm max-w-3xl px-4 pb-4 dark:prose-invert"}>
            <Markdown>{summary}</Markdown>
          </div>
        </section>
      )}

      <div ref={list} className={"min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4"}>
        {messages.length === 0 ? (
          <Empty description={`Say what you need, and ${peer.name} can reply here.`} title={"No Messages Yet"} />
        ) : (
          <ol className={"flex flex-col gap-3"}>
            {messages.map((message, index) => {
              const previous = messages[index - 1];
              const day = formatDay(message.createdAt);
              const isNewDay = !previous || formatDay(previous.createdAt) !== day;
              const mine = message.userId === userId;
              // Colleagues reply for the same organization, so their messages belong on this side.
              const isColleague = context === "organization" && !mine && message.userId !== peer.id;
              const isNewAuthor = isNewDay || previous.userId !== message.userId;

              return (
                <Fragment key={message.id}>
                  {isNewDay && <li className={"py-2 text-center text-xs font-medium text-muted-foreground"}>{day}</li>}
                  <MessageItem
                    author={
                      hasOrganization && !mine && isNewAuthor && message.user && message.userId !== peer.id
                        ? getFullName(message.user)
                        : undefined
                    }
                    message={message}
                    mine={mine}
                    side={mine || isColleague ? "right" : "left"}
                    onDelete={() => handleDelete(message)}
                    onEdit={() => setEditing(message)}
                  />
                </Fragment>
              );
            })}
          </ol>
        )}
      </div>

      <MessageComposer
        disabled={status !== "open"}
        editing={editing}
        roomId={roomId}
        onCancelEdit={() => setEditing(undefined)}
        onSend={handleSend}
      />
    </div>
  );
}
