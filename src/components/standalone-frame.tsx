import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import LogoTitle from "#/components/logo-title";
import ThemeParticles from "#/components/theme-particles";

/** Holds the forms people meet before the app: the form on one side, and what Initiate is on the other. */
export default function StandaloneFrame({ children }: { children: ReactNode }) {
  return (
    <div className={"grid min-h-full lg:grid-cols-2"}>
      <div className={"relative hidden flex-col justify-between overflow-hidden border-r bg-muted/40 p-10 lg:flex"}>
        <ThemeParticles className={"pointer-events-none absolute inset-0 opacity-40"} />
        <div className={"relative z-10"}>
          <HomeLink />
        </div>
        <div className={"relative z-10 max-w-lg"}>
          <p className={"text-3xl leading-tight font-semibold tracking-tight text-balance xl:text-4xl"}>
            Find the right digital service, and work with the people who build it.
          </p>
          <p className={"mt-4 leading-7 text-pretty text-muted-foreground"}>
            Compare services, post a problem, talk with a provider, and follow the work until it is done.
          </p>
        </div>
      </div>
      <div className={"flex flex-col px-4 py-6 sm:px-6"}>
        <div className={"lg:hidden"}>
          <HomeLink />
        </div>
        <div className={"m-auto w-full max-w-sm py-8"}>{children}</div>
      </div>
    </div>
  );
}

function HomeLink() {
  return (
    <Link
      aria-label={"Initiate Home"}
      className={
        "relative inline-flex min-h-11 items-center self-start rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      }
      to="/"
    >
      <LogoTitle className={"h-8 w-auto"} />
    </Link>
  );
}
