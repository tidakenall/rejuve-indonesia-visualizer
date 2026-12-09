"use client";

import { useId } from "react";
import { cx } from "@/lib/cx";

/* Immutable The Side mark from Design System Satu NG (app/src/components/brand/marks.ts).
 * Exact fixed numbers, round-capped strokes 12/100 wide, OKLCH deep-to-pale gradients,
 * Darker Color (CSS darken) crossings, and the crescent's two small stars. */
const SIDE_STROKES = [
  { d: "M66,12 Q-10,40 58,90", A: [66, 12] as const, B: [58, 90] as const },
  { d: "M58,90 Q28,56 54,30", A: [58, 90] as const, B: [54, 30] as const },
];

const SIDE_STARS = [
  { p: [82, 46] as const, r: 6 },
  { p: [76, 70] as const, r: 4.2 },
];

export function SideMark({
  size = 28,
  label,
  className,
}: {
  size?: number;
  label?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx("mark-ink shrink-0 text-galaxy-side", className)}
      style={{ isolation: "isolate" }}
    >
      <defs>
        {SIDE_STROKES.map((s, i) => (
          <linearGradient
            key={i}
            id={`${uid}m${i}`}
            gradientUnits="userSpaceOnUse"
            x1={s.A[0]}
            y1={s.A[1]}
            x2={s.B[0]}
            y2={s.B[1]}
          >
            <stop offset="0" style={{ stopColor: "var(--mark-deep-c)" }} />
            <stop offset="1" style={{ stopColor: "var(--mark-pale-c)" }} />
          </linearGradient>
        ))}
      </defs>
      {SIDE_STROKES.map((s, i) => (
        <path
          key={i}
          d={s.d}
          fill="none"
          stroke={`url(#${uid}m${i})`}
          strokeWidth={12}
          strokeLinecap="round"
        />
      ))}
      {SIDE_STARS.map((d, i) => (
        <circle
          key={i}
          cx={d.p[0]}
          cy={d.p[1]}
          r={d.r}
          style={{ fill: "var(--mark-pale-c)" }}
        />
      ))}
    </svg>
  );
}
