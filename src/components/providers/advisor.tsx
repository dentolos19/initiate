import type { UIMessage } from "ai";
import { BotMessageSquareIcon } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";
import type { PropsWithChildren } from "react";
import { toast } from "sonner";

import AdvisorDialog from "#/components/advisor-dialog";
import AdvisorPopover from "#/components/advisor-popover";
import { PopoverTrigger } from "#/components/ui/popover";
import useBackend from "#/hooks/use-backend";
import { useChat } from "#/hooks/use-chat";
import { cn, notifyLoading } from "#/lib/utils";

const AdvisorContext = createContext<{
  askAdvisor: (message?: string) => void;
  showAdvisorButton: () => void;
  hideAdvisorButton: () => void;
  showAdvisorPopover: () => void;
  showAdvisorDialog: () => void;
  hideAdvisorDialog: () => void;
  generateSummaryAndApply: (callback?: (summary: string) => void) => Promise<void>;
  askAdvisorWithSummaryCallback: (message?: string, callback?: (summary: string) => void) => void;
  messages: UIMessage[];
}>({
  askAdvisor: () => {},
  showAdvisorButton: () => {},
  hideAdvisorButton: () => {},
  showAdvisorPopover: () => {},
  showAdvisorDialog: () => {},
  hideAdvisorDialog: () => {},
  generateSummaryAndApply: async () => {},
  askAdvisorWithSummaryCallback: () => {},
  messages: [],
});

export function useAdvisor() {
  return useContext(AdvisorContext);
}

export default function AdvisorProvider(props: PropsWithChildren) {
  const backend = useBackend();
  const [buttonVisible, setButtonVisible] = useState<boolean>(true);
  const [popoverOpen, setPopoverOpen] = useState<boolean>(false);
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [summaryCallback, setSummaryCallback] = useState<((summary: string) => void) | undefined>();

  const chat = useChat({
    messages: [
      {
        id: "initial",
        role: "assistant",
        parts: [{ type: "text", text: "Tell me what your business needs, and I can look for services that fit." }],
      },
    ],
    onError: (error) => {
      toast.error(error.message);
    },
  });

  function askAdvisor(message?: string) {
    setPopoverOpen(true);
    if (message) {
      chat.sendMessage({
        text: message,
      });
    }
  }

  const showAdvisorButton = useCallback(() => {
    setButtonVisible(true);
  }, []);

  const hideAdvisorButton = useCallback(() => {
    setButtonVisible(false);
  }, []);

  function showAdvisorPopover() {
    setPopoverOpen(true);
    setDialogOpen(false);
  }

  function showAdvisorDialog() {
    setDialogOpen(true);
    setPopoverOpen(false);
  }

  function hideAdvisorDialog() {
    setDialogOpen(false);
    setSummaryCallback(undefined);
  }

  function askAdvisorWithSummaryCallback(message?: string, callback?: (summary: string) => void) {
    setSummaryCallback(() => callback);
    setDialogOpen(true);
    setPopoverOpen(false);
    if (message) {
      chat.sendMessage({
        text: message,
      });
    }
  }

  async function generateSummaryAndApply(callback?: (summary: string) => void) {
    if (chat.messages.length <= 1) {
      toast.error("Tell the Advisor about your problem first.");
      return;
    }

    if (!callback) {
      setDialogOpen(true);
      return;
    }
    try {
      callback(await notifyLoading("Writing your draft…", backend.ai.generateProblemStatementSummary(chat.messages)));
      hideAdvisorDialog();
      toast.success("Draft added to your post.");
    } catch (error) {
      console.error("Failed to write the draft.", error);
      toast.error("We couldn't write the draft. Try again.");
    }
  }

  return (
    <AdvisorContext.Provider
      value={{
        askAdvisor,
        showAdvisorButton,
        hideAdvisorButton,
        showAdvisorPopover,
        showAdvisorDialog,
        hideAdvisorDialog,
        generateSummaryAndApply,
        askAdvisorWithSummaryCallback,
        messages: chat.messages,
      }}
    >
      {props.children}

      {/* Advisor Popover */}
      <AdvisorPopover open={popoverOpen} onOpenChange={setPopoverOpen} data={chat}>
        <PopoverTrigger asChild>
          <button
            aria-label="Open Advisor"
            title="Open Advisor"
            type="button"
            className={cn(
              "fixed right-4 bottom-[calc(1rem+var(--concept-notice-height))] z-50 cursor-pointer rounded-lg border bg-background p-3 shadow-md transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              buttonVisible || "hidden",
            )}
            onClick={() => setPopoverOpen(true)}
          >
            <BotMessageSquareIcon className={"size-5"} />
          </button>
        </PopoverTrigger>
      </AdvisorPopover>

      {/* Advisor Dialog */}
      <AdvisorDialog open={dialogOpen} onOpenChange={setDialogOpen} data={chat} onSummaryGenerated={summaryCallback} />
    </AdvisorContext.Provider>
  );
}
