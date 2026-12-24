import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import useBackend from "#/hooks/use-backend";

/** Opens the conversation about an order: a buyer writes to the seller, and a seller writes as the organization. */
export default function useOrderConversation(side: "buyer" | "seller") {
  const backend = useBackend();
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);

  async function openConversation(buyerId: string | null | undefined, organizationId: string | undefined) {
    if (!organizationId || (side === "seller" && !buyerId)) return;
    setOpening(true);
    try {
      const room =
        side === "seller" && buyerId
          ? await backend.messages.createRoom(buyerId, organizationId)
          : await backend.messages.createOrganizationRoom(organizationId);
      await navigate({
        to: "/messages/$id",
        params: { id: room.id },
        search: side === "seller" ? { context: "organization", act: "organization" } : {},
      });
    } catch (error) {
      console.error("Failed to open the conversation.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't open the conversation.");
      setOpening(false);
    }
  }

  return { openConversation, opening };
}
