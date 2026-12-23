import { SendIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";

import AdvisorMessage from "#/components/advisor-message";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { useChatInternal } from "#/lib/hooks";

type Chat = ReturnType<typeof useChatInternal>;

/** The conversation and its input, shared by the small window and the full dialog. */
export default function AdvisorChat({
  actions,
  chat,
  children,
}: {
  actions?: ReactNode;
  chat: Chat;
  children?: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const waiting = chat.status === "submitted";
  const busy = chat.isLoading;

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [chat.messages, waiting]);

  return (
    <>
      <div
        ref={list}
        aria-label={"Conversation with the Advisor"}
        aria-live={"polite"}
        className={"flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 outline-none focus-visible:bg-muted/40"}
        role={"log"}
        tabIndex={0}
      >
        {chat.messages.map((message) => (
          <AdvisorMessage key={message.id} data={message} />
        ))}
        {waiting && <p className={"text-sm text-muted-foreground"}>The Advisor is writing…</p>}
        {chat.status === "error" && (
          <p className={"text-sm text-destructive"} role={"alert"}>
            The Advisor couldn&apos;t answer. Send your message again.
          </p>
        )}
      </div>
      {children}
      <form className={"flex gap-2 border-t p-3"} onSubmit={chat.handleSubmit}>
        <Input
          aria-label={"Message the Advisor"}
          placeholder={"Describe what you need…"}
          value={chat.input}
          onChange={chat.handleInputChange}
        />
        {actions}
        <Button aria-label={"Send Message"} disabled={busy || !chat.input.trim()} size={"icon"} type={"submit"}>
          <SendIcon />
        </Button>
      </form>
    </>
  );
}
