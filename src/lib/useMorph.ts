"use client";

import { useEffect, useRef, useState } from "react";

/* ui-satung chart morphing hook (Chart.tsx lines 54-87):
 * Quartic ease-out over 360ms on data changes; never animates on first mount or under reduced motion. */
const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;
const lerp = (a: number, b: number, e: number) => a + (b - a) * e;

function resample(a: number[], n: number): number[] {
  if (a.length === n) return a;
  if (!a.length) return Array(n).fill(0);
  return Array.from({ length: n }, (_, i) => {
    const pos = n < 2 ? 0 : (i * (a.length - 1)) / (n - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(a.length - 1, lo + 1);
    return lerp(a[lo], a[hi], pos - lo);
  });
}

export function useMorphArray(target: number[], ms = 360): number[] {
  const key = target.map((v) => v.toFixed(4)).join(",");
  const [shown, setShown] = useState<number[]>(target);
  const currentRef = useRef<number[]>(target);
  const mountedRef = useRef(false);
  const latestRef = useRef<number[]>(target);
  latestRef.current = target;

  useEffect(() => {
    const to = latestRef.current;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!mountedRef.current || reduced) {
      mountedRef.current = true;
      currentRef.current = to;
      setShown(to);
      return;
    }

    const from = resample(currentRef.current, to.length);
    const t0 = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      const e = easeOutQuart(t);
      const next = to.map((v, i) => lerp(from[i], v, e));
      currentRef.current = next;
      setShown(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);

  return mountedRef.current ? shown : target;
}

export function useMorphNumber(target: number, ms = 360): number {
  const [val] = useMorphArray([target], ms);
  return val ?? target;
}
