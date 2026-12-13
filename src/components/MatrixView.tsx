"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import { PILLAR_COMPACT, PILLAR_HEX } from "@/lib/constants";
import { playSwitch, playTick } from "@/lib/sound";
import type { BenefitPillar, BenefitPillarKey, RejuveMenu } from "@/lib/types";
import { cx } from "@/lib/cx";

interface MatrixViewProps {
  menus: RejuveMenu[];
  pillars: BenefitPillar[];
}

type WaveSortKey = "total" | BenefitPillarKey;

/* Build a smooth Catmull-Rom SVG spline across 8 benefit points (zero clunky rectangles!) */
function buildWavePath(scores: number[], width: number, height: number): {
  line: string;
  area: string;
  points: Array<{ x: number; y: number; score: number }>;
} {
  const padX = 14;
  const padTop = 7;
  const baseY = height - 6;
  const usableW = width - padX * 2;
  const usableH = baseY - padTop;

  const pts = scores.map((score, i) => ({
    x: padX + (i / Math.max(1, scores.length - 1)) * usableW,
    y: baseY - (Math.max(0, Math.min(5, score)) / 5) * usableH,
    score,
  }));

  if (pts.length === 0) return { line: "", area: "", points: [] };

  let line = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    line += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY} L ${pts[0].x.toFixed(1)} ${baseY} Z`;
  return { line, area, points: pts };
}

/* Revamped Awwwards Botanical Waveform Signature Matrix (ZERO rectangle heatmap cells!):
 * - Every formula displays a continuous organic Catmull-Rom botanical wave signature across 8 pillars
 * - Clicking any pillar axis sorts all formulas and illuminates that exact wave crest across the ledger
 * - Clean Grids-by-Obys 1px architectural rows with instant full-row polarity inversion on hover */
export function MatrixView({ menus, pillars }: MatrixViewProps) {
  const [sortKey, setSortKey] = useState<WaveSortKey>("total");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [hoveredPillarIdx, setHoveredPillarIdx] = useState<number | null>(null);

  const handleSort = (key: WaveSortKey) => {
    playSwitch();
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sorted = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...menus].sort((a, b) => {
      if (sortKey === "total") {
        return (a.total_benefit_score - b.total_benefit_score) * dir || a.name.localeCompare(b.name);
      }
      const diff = (a.benefit_scores[sortKey] ?? 0) - (b.benefit_scores[sortKey] ?? 0);
      return diff !== 0 ? diff * dir : b.total_benefit_score - a.total_benefit_score;
    });
  }, [menus, sortKey, sortDir]);

  const activeAxisIdx = useMemo(() => {
    if (hoveredPillarIdx !== null) return hoveredPillarIdx;
    if (sortKey === "total") return null;
    const idx = pillars.findIndex((p) => p.key === sortKey);
    return idx >= 0 ? idx : null;
  }, [hoveredPillarIdx, sortKey, pillars]);

  return (
    <section aria-label="Botanical waveform signature matrix" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-6">
      {/* Architectural Pillar Sort Ruler (zero boxy cells or swatch bars) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1 sm:gap-3 sm:border-b sm:border-border sm:pb-3">
        <div className="scroll-strip min-w-0 items-center gap-x-5 max-sm:-mx-5 max-sm:px-5 max-sm:pr-10 max-sm:scroll-fade-x sm:flex-wrap sm:gap-y-2">
          <button
            type="button"
            onClick={() => handleSort("total")}
            className={cx(
              "inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-bold whitespace-nowrap transition-colors pointer-coarse:h-11",
              sortKey === "total" ? "text-text" : "text-muted hover:text-text"
            )}
          >
            <span>Total index</span>
            {sortKey === "total" &&
              (sortDir === "desc" ? (
                <ArrowDown aria-hidden="true" className="h-3 w-3" strokeWidth={2.2} />
              ) : (
                <ArrowUp aria-hidden="true" className="h-3 w-3" strokeWidth={2.2} />
              ))}
          </button>

          {pillars.map((p, idx) => {
            const isActive = sortKey === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHoveredPillarIdx(idx);
                }}
                onPointerLeave={() => setHoveredPillarIdx(null)}
                onClick={() => handleSort(p.key)}
                className={cx(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-bold whitespace-nowrap transition-colors pointer-coarse:h-11",
                  isActive ? "text-text" : "text-muted hover:text-text"
                )}
              >
                <span>{PILLAR_COMPACT[p.key]}</span>
                {isActive &&
                  (sortDir === "desc" ? (
                    <ArrowDown aria-hidden="true" className="h-3 w-3" strokeWidth={2.2} />
                  ) : (
                    <ArrowUp aria-hidden="true" className="h-3 w-3" strokeWidth={2.2} />
                  ))}
              </button>
            );
          })}
        </div>

        <span className="hidden text-xs font-semibold text-muted sm:inline">
          {sorted.length} wave signatures
        </span>
      </div>

      {/* Sculptural Botanical Wave Signature Ledger */}
      <ul>
        {sorted.map((menu, rowIdx) => {
          const scores = pillars.map((p) => menu.benefit_scores[p.key] ?? 0);
          const { line, area, points } = buildWavePath(scores, 380, 48);
          const peakIdx =
            activeAxisIdx !== null
              ? activeAxisIdx
              : Math.max(0, scores.indexOf(Math.max(...scores)));
          const highlightColor = PILLAR_HEX[peakIdx % PILLAR_HEX.length];
          const activeVal =
            activeAxisIdx !== null ? scores[activeAxisIdx] : menu.total_benefit_score;

          return (
            <li
              key={menu.id}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") playTick(rowIdx % 6);
              }}
              className="group border-b border-border/75 text-text transition-colors duration-150 first:border-t [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-on-primary"
            >
              <Link
                href={`/drink/${menu.id}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3.5 text-current sm:px-5 lg:grid-cols-[260px_minmax(0,1fr)_96px]"
              >
                {/* Formula identity */}
                <div className="flex min-w-0 items-baseline gap-2 sm:gap-3.5">
                  <span className="w-6 shrink-0 text-xs font-bold opacity-65 group-hover:opacity-75">
                    {String(rowIdx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-base font-extrabold tracking-tight">
                      {menu.name}
                    </div>
                    <div className="truncate text-xs opacity-60 group-hover:opacity-80">
                      {menu.category}
                      {menu.calories_250ml !== null ? `, ${menu.calories_250ml} kcal` : ""}
                    </div>
                  </div>
                </div>

                {/* Continuous Organic Botanical Wave Signature (ZERO rectangles!) */}
                <div className="order-last col-span-2 flex w-0 min-w-full items-center justify-center lg:order-none lg:col-span-1 lg:w-auto lg:min-w-0">
                  <svg
                    viewBox="0 0 380 48"
                    aria-hidden="true"
                    className="h-auto w-full overflow-visible lg:h-12 lg:max-w-[420px]"
                  >
                    {/* Calibrated hairline baseline */}
                    <line
                      x1={14}
                      y1={42}
                      x2={366}
                      y2={42}
                      stroke="currentColor"
                      strokeOpacity={0.14}
                      strokeWidth={1}
                    />

                    {/* Subtle translucent waveform area */}
                    <path d={area} fill={highlightColor} fillOpacity={0.14} />

                    {/* Smooth Catmull-Rom botanical wave stroke */}
                    <path
                      d={line}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeOpacity={0.78}
                    />

                    {/* 8 harmonic stem needles + illuminated active crest beacon */}
                    {points.map((pt, pIdx) => {
                      const isPeak = pIdx === activeAxisIdx;
                      return (
                        <g key={pIdx}>
                          <line
                            x1={pt.x}
                            y1={42}
                            x2={pt.x}
                            y2={pt.y}
                            stroke={isPeak ? highlightColor : "currentColor"}
                            strokeOpacity={isPeak ? 0.9 : 0.16}
                            strokeWidth={isPeak ? 1.8 : 1}
                          />
                          {isPeak && (
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={3.5}
                              fill={highlightColor}
                            />
                          )}
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Right readout + open arrow */}
                <div className="flex shrink-0 items-center justify-end gap-3">
                  <span className="text-right text-sm font-black">
                    {activeAxisIdx !== null ? `${activeVal}/5` : `${menu.total_benefit_score}/40`}
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="h-4 w-4 opacity-45 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                    strokeWidth={2}
                  />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
