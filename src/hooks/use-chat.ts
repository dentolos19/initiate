import { useChat as useAiChat, type UseChatOptions } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import type { ChangeEvent, SyntheticEvent } from "react";
import { useState } from "react";

import useBackend from "#/hooks/use-backend";
import { BACKEND_URL } from "#/lib/client/request";

export function useChat(options: UseChatOptions<UIMessage>) {
  const backend = useBackend();
  const [input, setInput] = useState("");
  const chat = useAiChat({
    ...options,
    transport: new DefaultChatTransport({ api: `${BACKEND_URL}/ai/chat`, fetch: backend.fetch as typeof fetch }),
  });
  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault();
    if (!input.trim() || chat.status === "submitted" || chat.status === "streaming") return;
    void chat.sendMessage({ text: input });
    setInput("");
  }
  return {
    ...chat,
    input,
    handleSubmit,
    handleInputChange: (event: ChangeEvent<HTMLInputElement>) => setInput(event.target.value),
    isLoading: chat.status === "submitted" || chat.status === "streaming",
  };
}
