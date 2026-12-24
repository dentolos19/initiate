import type { ReactNode } from "react";

import AdvisorProvider from "#/components/providers/advisor";
import { PromptProvider } from "#/components/providers/prompt";
import SessionProvider from "#/components/providers/session";
import ThemeProvider from "#/components/providers/theme";
import { TooltipProvider } from "#/components/ui/tooltip";

export default function AppProvider(props: { children?: ReactNode }) {
  return (
    <ThemeProvider>
      <SessionProvider>
        <TooltipProvider>
          <PromptProvider>
            <AdvisorProvider>{props.children}</AdvisorProvider>
          </PromptProvider>
        </TooltipProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
