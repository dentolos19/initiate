import { Toaster as Sonner, type ToasterProps } from "sonner";

import { useTheme } from "#/components/providers/theme";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      // Sits under the top navigation, clear of the message box, the Advisor button, and the concept notice.
      position="top-center"
      offset={{ top: "4.5rem" }}
      mobileOffset={{ top: "4.5rem" }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
