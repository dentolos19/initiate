import { useLocation } from "@tanstack/react-router";
import { useMemo } from "react";

/** Reads the query string of the current page. */
export default function useSearchParams() {
  const search = useLocation({ select: (location) => location.search });
  return useMemo(() => new URLSearchParams(search), [search]);
}
