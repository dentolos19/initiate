import type { ComponentProps } from "react";

import { cn } from "#/lib/utils";

/** The wordmark in the color of the current theme. CSS picks the image, so it never flashes the wrong one. */
export default function LogoTitle({ className, ...props }: Omit<ComponentProps<"img">, "src" | "alt">) {
  return (
    <>
      <img {...props} className={cn("block dark:hidden", className)} src={"/assets/title-dark.png"} alt={"Initiate"} />
      <img
        {...props}
        className={cn("hidden dark:block", className)}
        src={"/assets/title-light.png"}
        alt={"Initiate"}
        loading={"lazy"}
      />
    </>
  );
}
