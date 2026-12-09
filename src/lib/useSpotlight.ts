"use client";

import { useCallback, type PointerEvent as ReactPointerEvent } from "react";

/* Neutral pointer-following spotlight coordinates for .fx-spotlight cards (ui-satung theme.css).
 * Updates CSS custom properties directly without React re-renders (fine pointers only). */
export function useSpotlightHandlers() {
  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--fx-x", `${(e.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty("--fx-y", `${(e.clientY - rect.top).toFixed(1)}px`);
  }, []);

  return { onPointerMove };
}
