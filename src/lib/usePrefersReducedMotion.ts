"use client";

import { useEffect, useState } from "react";

/* SSR-safe reduced-motion hook:
 * Always initializes to false during SSR and first client paint so server/client markup never diverges
 * (eliminates React hydration error #418), then syncs with prefers-reduced-motion after mount. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}
