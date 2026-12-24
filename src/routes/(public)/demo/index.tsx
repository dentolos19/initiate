import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "#/components/ui/button";
import { publicHead } from "#/lib/seo";
import End from "#/routes/(public)/demo/-components/end";
import Messaging from "#/routes/(public)/demo/-components/messaging";
import Search from "#/routes/(public)/demo/-components/search";
import Services from "#/routes/(public)/demo/-components/services";
import Structure from "#/routes/(public)/demo/-components/structure";

export const Route = createFileRoute("/(public)/demo/")({
  component: Page,
  head: () =>
    publicHead(
      "/demo",
      "How Initiate Works",
      "Follow one business problem from the first search to a finished project.",
    ),
});

function Page() {
  return (
    <div className={"size-full"}>
      <h1 className={"sr-only"}>How Initiate Works</h1>

      {/* Back Button */}
      <div className={"fixed top-3 left-3 z-20"}>
        <Button variant={"ghost"} asChild>
          <Link to="/">
            <ArrowLeftIcon />
            <span>Back</span>
          </Link>
        </Button>
      </div>

      {/* Animation Sections */}
      <Search text={"I want an AI solution for my business."} />
      <Services />
      <Messaging />
      <Structure />
      <End />
    </div>
  );
}
