"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useMorphArray } from "@/lib/useMorph";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { PILLAR_COLOR, UI_SPRING } from "@/lib/constants";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { cx } from "@/lib/cx";
import type { BenefitPillar, BenefitPillarKey, RejuveMenu } from "@/lib/types";

interface BenefitBarsChartProps {
  pillars: BenefitPillar[];
  menus: RejuveMenu[];
  onSelectPillar: (pillar: BenefitPillarKey) => void;
}

/* Horizontal Ranked Capsule Bars (ui-satung Chart.tsx):
 * - Single --chart-1 blue capsule bars on sunken tracks (6px height)
 * - Motion layout smoothly reorders rows when switching "Scores 4 & 5" <-> "Average"
 * - useMorphArray smoothly interpolates bar widths across filter changes */
export function BenefitBarsChart({ pillars, menus, onSelectPillar }: BenefitBarsChartProps) {
  const [mode, setMode] = useState<"count" | "avg">("count");
  const [hovered, setHovered] = useState<BenefitPillarKey | null>(null);
  const reduced = usePrefersReducedMotion();

  const rows = useMemo(() => {
    const n = menus.length;
    const computed = pillars.map((p) => {
      let strong = 0;
      let primary = 0;
      let sum = 0;
      for (const m of menus) {
        const sc = m.benefit_scores[p.key] ?? 0;
        sum += sc;
        if (sc >= 4) strong += 1;
        if (sc === 5) primary += 1;
      }
      const avg = n > 0 ? sum / n : 0;
      return { pillar: p, strong, primary, avg };
    });

    return computed.sort((a, b) =>
      mode === "count"
        ? b.strong - a.strong || b.primary - a.primary || b.avg - a.avg
        : b.avg - a.avg || b.strong - a.strong
    );
  }, [pillars, menus, mode]);

  const maxTotal = Math.max(1, menus.length);
  const strongFracs = useMorphArray(
    rows.map((r) => (mode === "count" ? r.strong / maxTotal : r.avg / 5)),
    360
  );
  const primaryFracs = useMorphArray(
    rows.map((r) => (mode === "count" ? r.primary / maxTotal : 0)),
    360
  );

  const leader = rows[0];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <h2 className="text-md font-bold text-text">Strength across eight benefit pillars</h2>
          <div className="flex flex-wrap items-baseline gap-2 text-sm text-muted">
            <span className="font-mono text-num font-extrabold text-primary">
              {leader ? (
                mode === "count" ? (
                  <AnimatedNumber value={leader.strong} />
                ) : (
                  <AnimatedNumber value={leader.avg} decimals={2} suffix="/5" />
                )
              ) : (
                "0"
              )}
            </span>
            <span>
              {leader
                ? mode === "count"
                  ? `menus lead in ${leader.pillar.short}`
                  : `highest mean in ${leader.pillar.short}`
                : "No matching menus"}
            </span>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Benefit metric"
          className="inline-flex h-control-sm items-center rounded-pill border border-border bg-sunken p-0.5"
        >
          {(
            [
              ["count", "Scores 4 & 5"],
              ["avg", "Average"],
            ] as const
          ).map(([id, label]) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(id)}
                className={cx(
                  "pressable relative flex h-7 cursor-pointer items-center rounded-pill px-3 text-xs font-semibold whitespace-nowrap",
                  active ? "text-text" : "text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="benefit-mode-pill"
                    transition={reduced ? { duration: 0 } : UI_SPRING}
                    className="absolute inset-0 rounded-pill bg-surface shadow-card ring-1 ring-border"
                  />
                )}
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {mode === "count" && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-2">
            <span className="swatch-bar" style={{ background: "var(--chart-1)" }} />
            Primary score (5)
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="swatch-bar"
              style={{
                background: "color-mix(in oklab, var(--chart-1) 36%, var(--surface))",
              }}
            />
            Strong score (4)
          </span>
        </div>
      )}

      <ul className="grid gap-1.5" aria-label="Benefit pillar rankings">
        {rows.map((r, idx) => {
          const isDim = hovered !== null && hovered !== r.pillar.key;
          const totalPct = Math.max(0, Math.min(100, (strongFracs[idx] ?? 0) * 100));
          const primPct = Math.max(0, Math.min(100, (primaryFracs[idx] ?? 0) * 100));

          return (
            <motion.li
              key={r.pillar.key}
              layout={reduced ? false : "position"}
              transition={reduced ? { duration: 0 } : { duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
            >
              <button
                type="button"
                onClick={() => onSelectPillar(r.pillar.key)}
                onPointerEnter={() => setHovered(r.pillar.key)}
                onPointerLeave={() => setHovered(null)}
                className={cx(
                  "pressable grid w-full cursor-pointer grid-cols-[minmax(124px,142px)_minmax(0,1fr)_96px] items-center gap-3 rounded-field px-2.5 py-2 text-left transition-opacity duration-[180ms]",
                  "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken",
                  isDim && "opacity-40"
                )}
                title={`${r.pillar.key}: ${r.strong} strong menus (${r.primary} primary), avg ${r.avg.toFixed(2)}/5. Click to view ranked menus.`}
              >
                <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-text">
                  <span
                    className="swatch-bar"
                    style={{ background: PILLAR_COLOR[r.pillar.key] }}
                  />
                  <span className="truncate">{r.pillar.short}</span>
                </span>

                <span
                  aria-hidden="true"
                  className="relative block h-1.5 w-full overflow-hidden rounded-pill bg-sunken"
                >
                  <span
                    className="absolute inset-y-0 left-0 rounded-pill"
                    style={{
                      width: `${totalPct}%`,
                      background:
                        mode === "count"
                          ? "color-mix(in oklab, var(--chart-1) 36%, var(--surface))"
                          : "var(--chart-1)",
                    }}
                  />
                  {mode === "count" && (
                    <span
                      className="absolute inset-y-0 left-0 rounded-pill"
                      style={{
                        width: `${primPct}%`,
                        background: "var(--chart-1)",
                      }}
                    />
                  )}
                </span>

                <span className="text-right font-mono text-xs text-muted">
                  {mode === "count" ? (
                    <>
                      <strong className="font-semibold text-text">{r.strong}</strong>{" "}
                      <span>({r.primary} top)</span>
                    </>
                  ) : (
                    <>
                      <strong className="font-semibold text-text">{r.avg.toFixed(2)}</strong>
                      <span> / 5</span>
                    </>
                  )}
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
