import { BadgeCheckIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "#/components/ui/tooltip";
import { cn } from "#/lib/utils";

export default function VerifiedBadge(props: ComponentProps<"span">) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span role={"img"} aria-label={"Verified seller"} className={cn("inline-block text-primary", props.className)}>
          <BadgeCheckIcon className={"size-5"} aria-hidden={"true"} />
        </span>
      </TooltipTrigger>
      <TooltipContent>Our team checked this seller.</TooltipContent>
    </Tooltip>
  );
}
