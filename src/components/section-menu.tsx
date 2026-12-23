import { PanelLeftIcon } from "lucide-react";

import { useSidebar } from "#/components/ui/sidebar";

/** Opens the sidebar on phones, and names the section people are in. */
export default function SectionMenu(props: { label: string }) {
  const { openMobile, toggleSidebar } = useSidebar();

  return (
    <button
      type={"button"}
      aria-expanded={openMobile}
      className={
        "flex h-12 shrink-0 items-center gap-2.5 border-b px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset md:hidden"
      }
      onClick={toggleSidebar}
    >
      <PanelLeftIcon className={"size-4 text-muted-foreground"} aria-hidden={"true"} />
      <span className={"truncate"}>{props.label}</span>
      <span className={"ml-auto text-muted-foreground"}>Menu</span>
    </button>
  );
}
