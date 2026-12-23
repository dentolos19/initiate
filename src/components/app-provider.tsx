import { ReactNode } from "react";

import { TooltipProvider } from "#/components/ui/tooltip";
import AdvisorProvider from "#/lib/providers/advisor";
import { PromptProvider } from "#/lib/providers/prompt";
import SessionProvider from "#/lib/providers/session";
import ThemeProvider from "#/lib/providers/theme";
import TourProvider from "#/lib/providers/tour";

export default function AppProvider(props: { children?: ReactNode }) {
  return (
    <ThemeProvider>
      <SessionProvider>
        <TooltipProvider>
          <PromptProvider>
            <AdvisorProvider>
              <TourProvider>{props.children}</TourProvider>
            </AdvisorProvider>
          </PromptProvider>
        </TooltipProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
