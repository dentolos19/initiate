import { ComponentProps } from "react";

import { Particles } from "#/components/ui/magic/particles";
import { useTheme } from "#/lib/providers/theme";
import { cn } from "#/lib/utils";

export default function ThemeParticles(props: ComponentProps<typeof Particles>) {
  const { resolvedTheme } = useTheme();
  return (
    <Particles
      {...props}
      className={cn("motion-reduce:hidden", props.className)}
      color={resolvedTheme === "dark" ? "#ffffff" : "#000000"}
    />
  );
}
