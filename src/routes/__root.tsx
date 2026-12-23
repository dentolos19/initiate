import { createRootRoute, HeadContent, Outlet, ScriptOnce, Scripts } from "@tanstack/react-router";

import AppProvider from "#/components/app-provider";
import ConceptNotice from "#/components/concept-notice";
import { Toaster } from "#/components/ui/sonner";

import styles from "../styles.css?url";

const themeScript = `(() => {
  try {
    const storedTheme = window.localStorage.getItem("theme");
    const theme = ["dark", "light", "system"].includes(storedTheme) ? storedTheme : "system";
    const resolvedTheme = theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
      : theme;
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(resolvedTheme);
    root.style.colorScheme = resolvedTheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      resolvedTheme === "dark" ? "#252525" : "#ffffff",
    );
  } catch {}
})()`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#ffffff" },
      { title: "Initiate" },
      {
        name: "description",
        content: "Discover collaborators, services, and practical resources for your next venture.",
      },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      { rel: "icon", href: "/assets/logo.png", type: "image/png" },
    ],
  }),
  component: Root,
  shellComponent: Document,
});

function Root() {
  return (
    <AppProvider>
      <Outlet />
      <Toaster richColors />
    </AppProvider>
  );
}

function Document({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <ScriptOnce>{themeScript}</ScriptOnce>
      </head>
      <body>
        {children}
        <ConceptNotice />
        <Scripts />
      </body>
    </html>
  );
}
