import type { ReactNode } from "react";

import AppNavigation from "#/components/app-navigation";

export default function AppShell(props: { children?: ReactNode }) {
  return (
    <div className="h-dvh w-full overflow-hidden bg-background pt-16">
      <a
        className="fixed top-2 left-4 z-60 -translate-y-16 rounded-md border bg-background px-3 py-2 text-sm font-medium transition-transform focus-visible:translate-y-0 focus-visible:ring-2 focus-visible:ring-ring"
        href="#main-content"
      >
        Skip to Main Content
      </a>
      <main
        id="main-content"
        className="h-[calc(100dvh-4rem-var(--concept-notice-height))] overflow-y-auto overscroll-contain [view-transition-name:content] focus:outline-none"
        tabIndex={-1}
      >
        {props.children}
      </main>
      <AppNavigation className="fixed inset-x-0 top-0 z-50" />
    </div>
  );
}
