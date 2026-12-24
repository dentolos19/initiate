import { useEffect, useState } from "react";

import useSearchParams from "#/hooks/use-search-params";

export function useStateUrl(key: string, initial: string) {
  const searchParams = useSearchParams();
  const [value, setValue] = useState<string>(initial);

  const keyValue = searchParams.get(key);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramValue = params.get(key);
    if (paramValue) setValue(paramValue);
  }, [key]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set(key, value);
    if (value === initial) params.delete(key);
    const search = params.size > 0 ? `?${params}` : "";
    if (search === window.location.search) return;
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${search}${window.location.hash}`,
    );
  }, [key, value, initial]);

  useEffect(() => {
    if (keyValue) {
      setValue(keyValue);
    } else {
      setValue(initial);
    }
  }, [keyValue, initial]);

  return [value, setValue] as const;
}
