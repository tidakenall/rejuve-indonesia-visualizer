"use client";

import { useMorphNumber } from "@/lib/useMorph";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

/* Grounded rolling figure: renders the exact final value in SSR HTML from byte 0,
 * morphs smoothly on state/filter updates, and stays instant under prefers-reduced-motion. */
export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
  className,
}: AnimatedNumberProps) {
  const shown = useMorphNumber(value, 320);
  const formatted =
    decimals > 0 ? shown.toFixed(decimals) : Math.round(shown).toLocaleString("en-US");

  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {formatted}
      {suffix}
    </span>
  );
}
