"use client";

import { useCallback, useSyncExternalStore } from "react";

/* SSR-safe media query: false on the server and during hydration, live afterwards. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

/* Matches Tailwind's max-sm. */
export const PHONE_QUERY = "(width < 40rem)";
/* No pointer that can hover: anything revealed on hover must show at rest. */
export const TOUCH_QUERY = "(hover: none)";
