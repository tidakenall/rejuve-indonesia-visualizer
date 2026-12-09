"use client";

import { useMemo, useState } from "react";
import { CATEGORY_COLOR, PILLAR_COLOR, PILLAR_COMPACT } from "@/lib/constants";
import type { BenefitPillar, BenefitPillarKey, RejuveMenu } from "@/lib/types";
import { cx } from "@/lib/cx";

interface CategoryHeatmapProps {
  categories: string[];
  pillars: BenefitPillar[];
  menus: RejuveMenu[];
  onDrillDown: (category: string, pillar: BenefitPillarKey) => void;
}

function heatStep(avg: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (avg <= 0.1) return 0;
  if (avg < 1.5) return 1;
  if (avg < 2.5) return 2;
  if (avg < 3.4) return 3;
  if (avg < 4.2) return 4;
  return 5;
}

/* 7 x 8 Single-Hue (--chart-1 blue) Magnitude Heatmap.
 * Rounded 3px tiles, 3px gaps, rectangular bar swatches (zero dots), live top-3 readout bar. */
export function CategoryHeatmap({
  categories,
  pillars,
  menus,
  onDrillDown,
}: CategoryHeatmapProps) {
  const [hovered, setHovered] = useState<{ cat: string; pillar: BenefitPillarKey } | null>(null);

  const matrix = useMemo(() => {
    const map: Record<string, Record<BenefitPillarKey, { avg: number; top3: RejuveMenu[] }>> = {};
    for (const cat of categories) {
      const catMenus = menus.filter((m) => m.category === cat);
      map[cat] = {} as Record<BenefitPillarKey, { avg: number; top3: RejuveMenu[] }>;
      for (const p of pillars) {
        const avg =
          catMenus.length > 0
            ? catMenus.reduce((acc, m) => acc + (m.benefit_scores[p.key] ?? 0), 0) / catMenus.length
            : 0;
        const top3 = [...catMenus]
          .sort(
            (a, b) =>
              (b.benefit_scores[p.key] ?? 0) - (a.benefit_scores[p.key] ?? 0) ||
              b.total_benefit_score - a.total_benefit_score
          )
          .slice(0, 3);
        map[cat][p.key] = { avg, top3 };
      }
    }
    return map;
  }, [categories, pillars, menus]);

  const activeCell = hovered ? matrix[hovered.cat]?.[hovered.pillar] : null;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-md font-bold text-text">Category benefits</h2>
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>Low</span>
          <div className="flex items-center gap-[3px]" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((lv) => (
              <span
                key={lv}
                className="block h-3 w-5 rounded-[3px]"
                style={{ background: `var(--heat-${lv})` }}
              />
            ))}
          </div>
          <span>High</span>
        </div>
      </div>

      <div className="min-w-0 overflow-x-auto pb-1">
        <div
          className="grid min-w-[740px] items-center gap-[3px]"
          style={{ gridTemplateColumns: `176px repeat(${pillars.length}, minmax(68px, 1fr))` }}
        >
          {/* Column header row */}
          <div className="px-2 py-1 text-xs font-semibold text-muted">Category</div>
          {pillars.map((p) => (
            <div
              key={p.key}
              className="flex flex-col items-center gap-1 px-1 py-1 text-center"
              title={p.key}
            >
              <span
                className="swatch-bar"
                style={{ background: PILLAR_COLOR[p.key] }}
              />
              <span className="text-xs font-semibold text-muted">{PILLAR_COMPACT[p.key]}</span>
            </div>
          ))}

          {/* Data rows */}
          {categories.map((cat) => {
            const catCount = menus.filter((m) => m.category === cat).length;
            return [
              <div
                key={`row-${cat}`}
                className="flex items-center gap-2 py-1 pr-2 text-xs font-semibold text-text"
              >
                <span
                  className="swatch-bar"
                  style={{ background: CATEGORY_COLOR[cat] ?? "var(--chart-7)" }}
                />
                <span className="truncate">{cat}</span>
                <span className="ml-auto font-mono text-xs font-normal text-muted">
                  {catCount}
                </span>
              </div>,
              ...pillars.map((p) => {
                const cell = matrix[cat][p.key];
                const step = heatStep(cell.avg);
                const isThis = hovered?.cat === cat && hovered?.pillar === p.key;
                const isDim = hovered !== null && !isThis && hovered.cat !== cat && hovered.pillar !== p.key;

                return (
                  <button
                    key={`${cat}-${p.key}`}
                    type="button"
                    disabled={catCount === 0}
                    onClick={() => onDrillDown(cat, p.key)}
                    onPointerEnter={() => setHovered({ cat, pillar: p.key })}
                    onPointerLeave={() => setHovered(null)}
                    className={cx(
                      "pressable flex h-10 cursor-pointer items-center justify-center rounded-[3px] font-mono text-xs font-semibold transition-[opacity,background-color,color] duration-[180ms] disabled:cursor-not-allowed disabled:opacity-40",
                      isThis && "ring-2 ring-primary ring-inset",
                      isDim && "opacity-55"
                    )}
                    style={{
                      background: `var(--heat-${step})`,
                      color: `var(--heat-${step}-ink)`,
                    }}
                    aria-label={`${cat}, ${p.key}: mean ${cell.avg.toFixed(2)} out of 5`}
                  >
                    {catCount > 0 ? cell.avg.toFixed(1) : "—"}
                  </button>
                );
              }),
            ];
          })}
        </div>
      </div>

      {/* Live readout appears strictly when inspecting a tile */}
      <div
        aria-live="polite"
        className="flex min-h-[24px] flex-wrap items-center justify-between gap-2 text-xs text-muted"
      >
        {hovered && activeCell && (
          <>
            <span className="text-text">
              <strong>{hovered.cat}</strong>, <strong>{hovered.pillar}</strong>:{" "}
              <span className="font-mono font-semibold">{activeCell.avg.toFixed(2)}/5</span>
            </span>
            {activeCell.top3.length > 0 && (
              <span>
                {activeCell.top3
                  .map((m) => `${m.name} (${m.benefit_scores[hovered.pillar]}/5)`)
                  .join(", ")}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
