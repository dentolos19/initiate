import { ChevronDownIcon } from "lucide-react";
import { ComponentProps, useEffect, useState } from "react";
import { toast } from "sonner";

import AdvisorChat from "#/components/advisor-chat";
import { Button } from "#/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "#/components/ui/dialog";
import useBackend from "#/lib/backend/client";
import { useChatInternal } from "#/lib/hooks";
import { cn } from "#/lib/utils";

export default function AdvisorDialog({
  children,
  data,
  onSummaryGenerated,
  ...props
}: ComponentProps<typeof Dialog> & {
  data: ReturnType<typeof useChatInternal>;
  onSummaryGenerated?: (summary: string) => void;
}) {
  const backend = useBackend();
  const [suggestions, setSuggestions] = useState([
    "Help me find a service for my problem.",
    "How can my team save time?",
    "Which tools help with project management?",
  ]);
  const [suggestionsHidden, setSuggestionsHidden] = useState(false);

  const handleSuggestion = async (suggestion: string) => {
    // The model offers this one itself. It ends the interview, so it never goes to the chat.
    if (!suggestion.toLowerCase().includes("generate draft")) {
      await data.sendMessage({ text: suggestion });
      return;
    }
    if (data.messages.length <= 1) {
      toast.error("Tell the Advisor about your problem first.");
      return;
    }
    try {
      onSummaryGenerated?.(await backend.ai.generateProblemStatementSummary(data.messages));
      toast.success("Draft added to your post.");
      props.onOpenChange?.(false);
    } catch (error) {
      console.error("Failed to write the draft.", error);
      toast.error("We couldn't write the draft. Try again.");
    }
  };

  useEffect(() => {
    if (data.status !== "ready" || data.messages.length < 2) return;
    let active = true;
    setSuggestions([]);
    backend.ai
      .generateSuggestions(data.messages)
      .then((items) => {
        if (active) setSuggestions(items);
      })
      .catch((error) => {
        console.error("Failed to suggest replies.", error);
      });
    return () => {
      active = false;
    };
  }, [data.status, data.messages, backend.ai]);

  return (
    <Dialog {...props}>
      {children}
      <DialogContent
        className={"flex h-[min(48rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"}
      >
        <div className={"shrink-0 border-b p-4 pr-12"}>
          <DialogTitle>Advisor</DialogTitle>
          <DialogDescription className={"mt-1"}>Answers are written by AI and can be wrong.</DialogDescription>
        </div>
        <AdvisorChat
          actions={
            suggestions.length > 0 && (
              <Button
                aria-expanded={!suggestionsHidden}
                aria-label={"Suggestions"}
                size={"icon"}
                title={suggestionsHidden ? "Show Suggestions" : "Hide Suggestions"}
                type={"button"}
                variant={"outline"}
                onClick={() => setSuggestionsHidden(!suggestionsHidden)}
              >
                <ChevronDownIcon className={cn("transition-transform", suggestionsHidden && "rotate-180")} />
              </Button>
            )
          }
          chat={data}
        >
          {!suggestionsHidden && suggestions.length > 0 && (
            <div className={"flex max-h-40 shrink-0 flex-wrap gap-2 overflow-y-auto border-t p-3"}>
              {suggestions.map((suggestion) => (
                <Button
                  key={suggestion}
                  className={"h-auto min-h-8 max-w-full py-1.5 text-left whitespace-normal"}
                  disabled={data.isLoading}
                  size={"sm"}
                  variant={"outline"}
                  onClick={() => handleSuggestion(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          )}
        </AdvisorChat>
      </DialogContent>
    </Dialog>
  );
}
