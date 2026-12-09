"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { BottlePhoto } from "@/components/ui/BottlePhoto";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { CATEGORY_COLOR, EASE_OUT, UI_SPRING } from "@/lib/constants";
import { cx } from "@/lib/cx";
import type { RejuveMenu } from "@/lib/types";

interface CalorieEfficiencyChartProps {
  menus: RejuveMenu[];
  onOpenDetail: (menu: RejuveMenu) => void;
}

type LensMode = "landscape" | "calories";

/* Apple HIG Dual-Lens Instrument Plot:
 * - Lens 1 (default): All 76 menus plotted by Restorative Index (Immunity + Digestion + Anti-infl., /15)
 *   vs Daily Vitality Index (Energy + Hydration + Skin & eyes + Heart, /20) with deterministic anti-overlap spread.
 * - Lens 2: Menus with officially published calories_250ml plotted against total benefit score (/40).
 * - ZERO circular dots: crisp rounded squares (rx=2.5), snapping crosshair guides, and pinned real-photo bottle inspector. */
export function CalorieEfficiencyChart({ menus, onOpenDetail }: CalorieEfficiencyChartProps) {
  const reduced = usePrefersReducedMotion();
  const [lens, setLens] = useState<LensMode>("landscape");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [lockedId, setLockedId] = useState<string | null>(null);

  const calorieMenus = useMemo(
    () =>
      menus
        .filter((m): m is RejuveMenu & { calories_250ml: number } => m.calories_250ml !== null)
        .sort((a, b) => a.calories_250ml - b.calories_250ml),
    [menus]
  );

  // Compute deterministic coordinates per lens (micro-offset overlapping coordinates cleanly)
  const points = useMemo(() => {
    if (lens === "calories") {
      return calorieMenus.map((m) => ({
        menu: m,
        xVal: m.calories_250ml,
        yVal: m.total_benefit_score,
        xRaw: m.calories_250ml,
        yRaw: m.total_benefit_score,
      }));
    }

    const bucketCounts = new Map<string, number>();
    return menus.map((m) => {
      const restorative =
        (m.benefit_scores["Immunity & antioxidants"] ?? 0) +
        (m.benefit_scores["Digestion & detox"] ?? 0) +
        (m.benefit_scores["Anti-inflammatory & respiratory"] ?? 0);
      const vitality =
        (m.benefit_scores["Energy & muscle recovery"] ?? 0) +
        (m.benefit_scores["Hydration & electrolytes"] ?? 0) +
        (m.benefit_scores["Skin & eye health"] ?? 0) +
        (m.benefit_scores["Heart & blood circulation"] ?? 0);

      const key = `${restorative}:${vitality}`;
      const occ = bucketCounts.get(key) ?? 0;
      bucketCounts.set(key, occ + 1);

      // Gentle deterministic spiral spread so coincident integer scores remain individually clickable
      const ring = occ === 0 ? 0 : 0.24 + Math.floor((occ - 1) / 6) * 0.16;
      const theta = occ * 1.15;
      const dx = occ === 0 ? 0 : Math.round(Math.cos(theta) * ring * 100) / 100;
      const dy = occ === 0 ? 0 : Math.round(Math.sin(theta) * ring * 100) / 100;

      return {
        menu: m,
        xVal: Math.round(Math.max(1.5, Math.min(15.3, restorative + dx)) * 100) / 100,
        yVal: Math.round(Math.max(1.5, Math.min(20.3, vitality + dy)) * 100) / 100,
        xRaw: restorative,
        yRaw: vitality,
      };
    });
  }, [lens, menus, calorieMenus]);

  const defaultPoint = useMemo(
    () =>
      points.find((p) => p.menu.id === "asian-green") ??
      points.find((p) => Boolean(p.menu.image)) ??
      points[0] ??
      null,
    [points]
  );

  const activePoint = useMemo(() => {
    const id = hoveredId ?? lockedId;
    if (id) {
      const found = points.find((p) => p.menu.id === id);
      if (found) return found;
    }
    return defaultPoint;
  }, [hoveredId, lockedId, points, defaultPoint]);

  if (points.length === 0) return null;

  const W = 680;
  const H = 324;
  const padL = 24;
  const padR = 46;
  const padT = 22;
  const padB = 40;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const minX = lens === "calories" ? 0 : 1;
  const maxX = lens === "calories" ? 320 : 16;
  const minY = lens === "calories" ? 10 : 2;
  const maxY = lens === "calories" ? 34 : 21;

  const xOf = (v: number) => Math.round((padL + ((v - minX) / (maxX - minX)) * plotW) * 10) / 10;
  const yOf = (v: number) =>
    Math.round((padT + (1 - (v - minY) / (maxY - minY)) * plotH) * 10) / 10;

  const xTicks = lens === "calories" ? [0, 80, 160, 240, 320] : [2, 5, 8, 11, 14];
  const yTicks = lens === "calories" ? [12, 18, 24, 30] : [4, 8, 12, 16, 20];

  const activeX = activePoint ? xOf(activePoint.xVal) : null;
  const activeY = activePoint ? yOf(activePoint.yVal) : null;
  const activeMenu = activePoint?.menu ?? null;

  return (
    <section
      aria-label="Benefit landscape and calorie map"
      className="grid gap-4 rounded-[24px] bg-surface p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-md font-bold text-text">
          {lens === "landscape" ? "Benefit map" : "Calories vs. benefits"}
        </h2>

        <div
          role="radiogroup"
          aria-label="Chart lens"
          className="inline-flex h-control-sm items-center rounded-pill border border-border bg-sunken p-0.5"
        >
          {(
            [
              ["landscape", `All ${menus.length} map`],
              ["calories", `Verified kcal (${calorieMenus.length})`],
            ] as const
          ).map(([id, label]) => {
            const active = lens === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setLens(id);
                  setLockedId(null);
                  setHoveredId(null);
                }}
                className={cx(
                  "pressable relative flex h-7 cursor-pointer items-center rounded-pill px-3 text-xs font-semibold whitespace-nowrap",
                  active
                    ? "text-text"
                    : "text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="landscape-lens-pill"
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

      {/* Category swatch legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
        {Array.from(new Set(points.map((p) => p.menu.category))).map((cat) => (
          <span key={cat} className="inline-flex items-center gap-1.5">
            <span
              className="swatch-bar"
              style={{ background: CATEGORY_COLOR[cat] ?? "var(--chart-7)" }}
            />
            <span>{cat}</span>
          </span>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-5 xl:grid-cols-[minmax(0,1.45fr)_330px]">
        {/* Left: Apple HIG Instrument SVG Plot */}
        <div className="min-w-0 overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full min-w-[540px]"
            role="img"
            aria-label={
              lens === "landscape"
                ? "Interactive benefit landscape plotting all matching menus by restorative and vitality scores"
                : "Interactive plot comparing published calories per 250 ml against total benefit score"
            }
          >
            {/* Horizontal grid hairlines & trailing mono y-axis */}
            {yTicks.map((tick) => {
              const y = yOf(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke="var(--chart-grid)"
                    strokeWidth={1}
                  />
                  <text
                    x={W - padR + 8}
                    y={y + 4}
                    textAnchor="start"
                    style={{
                      fontSize: "12px",
                      fontFamily: "var(--font-mono)",
                      fill: "var(--steel)",
                    }}
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Vertical guide lines & bottom axis labels */}
            {xTicks.map((tick) => {
              const x = xOf(tick);
              return (
                <g key={tick}>
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={H - padB}
                    stroke="var(--chart-grid)"
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={H - padB + 18}
                    textAnchor="middle"
                    style={{
                      fontSize: "12px",
                      fontFamily: "var(--font-mono)",
                      fill: "var(--steel)",
                    }}
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Axis captions */}
            <text
              x={padL}
              y={H - 4}
              textAnchor="start"
              style={{ fontSize: "12px", fill: "var(--text-muted)" }}
            >
              {lens === "landscape"
                ? "Restorative & immunity index (/15)"
                : "Published calories per 250 ml"}
            </text>
            <text
              x={W - padR}
              y={14}
              textAnchor="end"
              style={{ fontSize: "12px", fill: "var(--text-muted)" }}
            >
              {lens === "landscape" ? "Vitality, skin & energy (/20)" : "Total benefit score (/40)"}
            </text>

            {/* Snapping crosshair lines to both axes */}
            {activeX !== null && activeY !== null && (
              <g aria-hidden="true">
                <line
                  x1={activeX}
                  y1={padT}
                  x2={activeX}
                  y2={H - padB}
                  stroke="var(--chart-axis)"
                  strokeWidth={1.25}
                />
                <line
                  x1={padL}
                  y1={activeY}
                  x2={W - padR}
                  y2={activeY}
                  stroke="var(--chart-axis)"
                  strokeWidth={1.25}
                />
              </g>
            )}

            {/* Plotted rounded-square markers (ZERO circular dots) */}
            {points.map((pt) => {
              const cx = xOf(pt.xVal);
              const cy = yOf(pt.yVal);
              const isActive = activeMenu?.id === pt.menu.id;
              const isDim = activeMenu !== null && !isActive;
              const sz = isActive ? 13 : pt.menu.image ? 9.5 : 8;
              const color = CATEGORY_COLOR[pt.menu.category] ?? "var(--chart-7)";

              return (
                <g
                  key={pt.menu.id}
                  className="cursor-pointer transition-opacity duration-150"
                  opacity={isDim ? 0.28 : 1}
                  onPointerEnter={() => setHoveredId(pt.menu.id)}
                  onPointerLeave={() => setHoveredId(null)}
                  onClick={() => setLockedId((cur) => (cur === pt.menu.id ? null : pt.menu.id))}
                >
                  <rect x={cx - 10} y={cy - 10} width={20} height={20} fill="transparent" />
                  <rect
                    x={cx - sz / 2}
                    y={cy - sz / 2}
                    width={sz}
                    height={sz}
                    rx={2.5}
                    fill={color}
                    fillOpacity={isActive ? 1 : 0.8}
                    stroke={isActive ? "var(--text)" : "var(--surface)"}
                    strokeWidth={isActive ? 2 : 1.2}
                  >
                    <title>
                      {pt.menu.name}:{" "}
                      {lens === "landscape"
                        ? `Restorative ${pt.xRaw}/15, Vitality ${pt.yRaw}/20`
                        : `${pt.xRaw} kcal, ${pt.yRaw}/40 total benefit`}
                    </title>
                  </rect>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Pinned Real-Photo Studio Bottle Inspector */}
        <div className="min-w-0 border-t border-border pt-4 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-5">
          <AnimatePresence mode="wait" initial={false}>
            {activePoint && activeMenu && (
              <motion.div
                key={activeMenu.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0.08 : 0.14, ease: EASE_OUT }}
                className="grid gap-3"
              >
                <div className="flex items-start gap-3">
                  <BottlePhoto menu={activeMenu} size="compact" className="h-16 w-16" />
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <h3 className="truncate text-md font-extrabold text-text">{activeMenu.name}</h3>
                    <span className="text-xs text-muted">
                      {activeMenu.category}, {activeMenu.subline}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 border-y border-border py-2.5">
                  {lens === "landscape" ? (
                    <>
                      <div className="border-l border-border pl-2.5">
                        <div className="text-xs text-muted">Restorative</div>
                        <div className="font-mono text-sm font-bold text-text">
                          {activePoint.xRaw}/15
                        </div>
                      </div>
                      <div className="border-l border-border pl-2.5">
                        <div className="text-xs text-muted">Vitality</div>
                        <div className="font-mono text-sm font-bold text-text">
                          {activePoint.yRaw}/20
                        </div>
                      </div>
                      <div className="border-l border-border pl-2.5">
                        <div className="text-xs text-muted">Total</div>
                        <div className="font-mono text-sm font-bold text-text">
                          {activeMenu.total_benefit_score}/40
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="border-l border-border pl-2.5">
                        <div className="text-xs text-muted">Calories</div>
                        <div className="text-sm font-bold text-text">
                          <span className="font-mono">{activeMenu.calories_250ml}</span> kcal
                        </div>
                      </div>
                      <div className="border-l border-border pl-2.5">
                        <div className="text-xs text-muted">Benefits</div>
                        <div className="font-mono text-sm font-bold text-text">
                          {activeMenu.total_benefit_score}/40
                        </div>
                      </div>
                      <div className="border-l border-border pl-2.5">
                        <div className="text-xs text-muted">Per 100 kcal</div>
                        <div className="font-mono text-sm font-bold text-text">
                          {(
                            (activeMenu.total_benefit_score /
                              Math.max(1, activeMenu.calories_250ml ?? 1)) *
                            100
                          ).toFixed(1)}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <p className="text-xs text-muted">{activeMenu.benefit_summary}</p>

                <div className="flex flex-wrap gap-1">
                  {activeMenu.ingredients.slice(0, 4).map((ing) => (
                    <span
                      key={ing}
                      className="inline-flex h-chip items-center rounded-pill bg-sunken px-2.5 text-xs font-medium text-text"
                    >
                      {ing}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenDetail(activeMenu)}
                  className="pressable inline-flex h-control-sm w-fit cursor-pointer items-center gap-1.5 rounded-pill bg-primary px-3.5 text-xs font-semibold text-on-primary"
                >
                  <span>Inspect bottle dossier</span>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
