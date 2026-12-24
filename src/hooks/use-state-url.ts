import { useCallback } from "react";

import useSearchParams from "#/hooks/use-search-params";

/** Keeps a value in the query string, and leaves it out while it is the initial one. */
export function useStateUrl(key: string, initial: string) {
  const value = useSearchParams().get(key) || initial;

  const setValue = useCallback(
    (value: string) => {
      const url = new URL(window.location.href);
      if (value === initial) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
      window.history.replaceState(window.history.state, "", url);
    },
    [key, initial],
  );

  return [value, setValue] as const;
}
