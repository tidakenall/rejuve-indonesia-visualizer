"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* Canvas text is drawn in logical pixels, so a wide drawing squeezed into a phone turns 11px
 * labels into 4px ones. Below `compactBelow` the canvas is laid out at its real width instead,
 * and the caller picks a geometry that fits. Also reports whether it is on screen, so animation
 * loops stop burning battery once scrolled past. */
export function useCanvasStage(
  ref: RefObject<HTMLCanvasElement | null>,
  designWidth: number,
  compactBelow: number
) {
  const [width, setWidth] = useState(designWidth);
  const visibleRef = useRef(true);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      if (w > 0) setWidth(w < compactBelow ? w : designWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [ref, designWidth, compactBelow]);

  return { width, compact: width !== designWidth, visibleRef };
}
