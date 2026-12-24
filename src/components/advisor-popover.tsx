import { Maximize2Icon } from "lucide-react";
import type { ComponentProps } from "react";

import AdvisorChat from "#/components/advisor-chat";
import { useAdvisor } from "#/components/providers/advisor";
import { Button } from "#/components/ui/button";
import { Popover, PopoverContent } from "#/components/ui/popover";
import { useChat } from "#/hooks/use-chat";

export default function AdvisorPopover({
  children,
  data,
  ...props
}: ComponentProps<typeof Popover> & { data: ReturnType<typeof useChat> }) {
  const { showAdvisorDialog } = useAdvisor();

  return (
    <Popover {...props}>
      {children}
      <PopoverContent
        align={"end"}
        aria-label={"Advisor"}
        className={
          "flex h-[min(32rem,var(--radix-popover-content-available-height))] w-[calc(100vw-2rem)] flex-col p-0 sm:w-104"
        }
      >
        <div className={"flex items-center justify-between border-b py-2 pr-2 pl-4"}>
          <h2 className={"font-semibold"}>Advisor</h2>
          <Button
            aria-label={"Open in a Larger Window"}
            size={"icon"}
            title={"Open in a Larger Window"}
            variant={"ghost"}
            onClick={showAdvisorDialog}
          >
            <Maximize2Icon />
          </Button>
        </div>
        <AdvisorChat chat={data} />
      </PopoverContent>
    </Popover>
  );
}
