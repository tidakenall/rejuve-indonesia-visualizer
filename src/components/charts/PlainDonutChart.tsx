"use client";

import { useState } from "react";
import { useMorphArray } from "@/lib/useMorph";
import { CATEGORY_COLOR } from "@/lib/constants";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { cx } from "@/lib/cx";

interface DonutDatum {
  category: string;
  count: number;
}

interface PlainDonutChartProps {
  data: DonutDatum[];
  total: number;
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
}

/* Clean ui-satung DonutChart variant="plain" with real-time 360ms quartic arc morphing.
 * 14px round-ended arcs with 2px gaps, zero dotted outer orbit, zero moon dot,
 * and unclipped legend column with rectangular bar swatches. */
export function PlainDonutChart({
  data,
  total,
  activeCategory,
  onSelectCategory,
}: PlainDonutChartProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const morphedCounts = useMorphArray(
    data.map((d) => d.count),
    360
  );

  const size = 200;
  const stroke = 14;
  const r = size / 2;
  const rr = r - stroke / 2 - 4;
  const circumference = 2 * Math.PI * rr;
  const sum = morphedCounts.reduce((a, b) => a + b, 0);
  const nonZeroCount = morphedCounts.filter((v) => v > 0.05).length;
  const gap = nonZeroCount > 1 ? stroke + 4 : 0;

  let acc = 0;
  const focusCat = hovered ?? (activeCategory !== "all" ? activeCategory : null);
  const focusItem = focusCat ? data.find((d) => d.category === focusCat) : null;
  const centerValue = focusItem ? focusItem.count : total;
  const centerPct = total > 0 ? (centerValue / total) * 100 : 0;
  const centerLabel = focusItem ? focusItem.category : "All categories";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 sm:grid-cols-[200px_minmax(240px,1fr)]">
      <div className="relative mx-auto h-[200px] w-[200px] shrink-0">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label="Menu distribution by category"
          className="block -rotate-90"
        >
          <circle
            cx={r}
            cy={r}
            r={rr}
            fill="none"
            stroke="var(--chart-grid)"
            strokeWidth={stroke}
          />
          {sum > 0 &&
            data.map((d, idx) => {
              const val = morphedCounts[idx] ?? 0;
              if (val <= 0.02) return null;
              const segLen = (val / sum) * circumference;
              const offset = -acc;
              acc += segLen;
              const visibleLen = Math.max(0.5, segLen - gap);
              const isDim = hovered !== null && hovered !== d.category;
              const isHot = hovered === d.category || activeCategory === d.category;

              return (
                <circle
                  key={d.category}
                  cx={r}
                  cy={r}
                  r={rr}
                  fill="none"
                  stroke={CATEGORY_COLOR[d.category] ?? "var(--chart-7)"}
                  strokeWidth={isHot ? stroke + 2.5 : stroke}
                  strokeLinecap="round"
                  strokeDasharray={`${visibleLen.toFixed(2)} ${circumference.toFixed(2)}`}
                  strokeDashoffset={(offset - gap / 2).toFixed(2)}
                  opacity={isDim ? 0.3 : 1}
                  className="cursor-pointer transition-opacity duration-200 ease-out"
                  onPointerEnter={() => setHovered(d.category)}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() =>
                    onSelectCategory(activeCategory === d.category ? "all" : d.category)
                  }
                />
              );
            })}
        </svg>

        <div className="pointer-events-none absolute inset-0 grid place-content-center px-6 text-center">
          <div className="font-mono text-num font-extrabold text-text">
            <AnimatedNumber value={centerValue} />
          </div>
          <div className="mt-0.5 truncate text-xs text-muted" title={centerLabel}>
            {centerLabel}
          </div>
          <div className="font-mono text-xs text-muted">
            <AnimatedNumber value={centerPct} decimals={1} suffix="%" />
          </div>
        </div>
      </div>

      <ul className="grid min-w-0 gap-1" aria-label="Category breakdown">
        {data.map((d) => {
          const pct = total > 0 ? ((d.count / total) * 100).toFixed(1) : "0.0";
          const isSelected = activeCategory === d.category;
          const isDim = hovered !== null && hovered !== d.category;

          return (
            <li key={d.category}>
              <button
                type="button"
                onClick={() => onSelectCategory(isSelected ? "all" : d.category)}
                onPointerEnter={() => setHovered(d.category)}
                onPointerLeave={() => setHovered(null)}
                className={cx(
                  "pressable flex h-row w-full cursor-pointer items-center gap-2.5 rounded-field px-3 text-left text-sm",
                  isSelected
                    ? "bg-sunken font-semibold text-text ring-1 ring-border"
                    : "text-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken",
                  isDim && "opacity-55"
                )}
              >
                <span
                  className="swatch-bar"
                  style={{ background: CATEGORY_COLOR[d.category] ?? "var(--chart-7)" }}
                />
                <span className="min-w-0 flex-1 whitespace-nowrap">{d.category}</span>
                <span className="font-mono text-xs font-semibold text-text">{d.count}</span>
                <span className="w-11 text-right font-mono text-xs text-muted">{pct}%</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
