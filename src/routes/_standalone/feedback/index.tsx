import { FilloutStandardEmbed } from "@fillout/react";
import { createFileRoute } from "@tanstack/react-router";

import { useSession } from "#/lib/providers/session";

export const Route = createFileRoute("/_standalone/feedback/")({ component: Page });

function Page() {
  const session = useSession();

  return (
    <>
      <h1 className="sr-only">Feedback</h1>
      <FilloutStandardEmbed
        filloutId={"57ZDENpZYLus"}
        parameters={{
          name: session.user?.fullName,
          email: session.user?.emails[0],
        }}
      />
    </>
  );
}
