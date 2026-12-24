import { createFileRoute } from "@tanstack/react-router";
import { MessageCircleIcon } from "lucide-react";

import Empty from "#/components/ui/empty";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/(platform)/messages/")({ component: Page, head: () => pageHead("Messages") });

function Page() {
  return (
    <Empty
      className={"m-auto"}
      description={"Choose one from the list to read and reply."}
      icon={MessageCircleIcon}
      title={"No Conversation Open"}
    />
  );
}
