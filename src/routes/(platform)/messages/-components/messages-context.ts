import { createContext, useContext } from "react";

interface MessagesContextType {
  refreshRooms: () => void;
}

export const MessagesContext = createContext<MessagesContextType | null>(null);

export function useMessagesContext() {
  const context = useContext(MessagesContext);
  if (!context) throw new Error("useMessagesContext must be used within MessagesContext");
  return context;
}
