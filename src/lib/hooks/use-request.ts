import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from "react";

type Result<T> = { data?: T; failed: boolean; request?: () => Promise<T> };

/**
 * Loads data for a page and ignores answers that arrive too late. Wrap `request` in `useCallback`: a new one starts
 * over from nothing, while `reload` keeps the current data on screen until the answer arrives.
 */
export function useRequest<T>(request: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>({ failed: false });

  useEffect(() => {
    let active = true;
    request()
      .then((data) => {
        if (active) setResult({ data, failed: false, request });
      })
      .catch((error: unknown) => {
        console.error("Failed to load the data for this page.", error);
        if (active) setResult({ failed: true, request });
      });
    return () => {
      active = false;
    };
  }, [attempt, request]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  const setData: Dispatch<SetStateAction<T>> = useCallback((value) => {
    setResult((current) => {
      if (current.data === undefined) return current;
      const data = typeof value === "function" ? (value as (data: T) => T)(current.data) : value;
      return { ...current, data };
    });
  }, []);

  const isCurrent = result.request === request;
  const data = isCurrent ? result.data : undefined;
  const failed = isCurrent && result.failed;
  return { data, failed, loading: data === undefined && !failed, reload, setData };
}
