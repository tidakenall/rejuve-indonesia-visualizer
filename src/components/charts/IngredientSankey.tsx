"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { FUNCTIONAL_HIGHLIGHTS, PILLAR_COLOR, UI_SPRING } from "@/lib/constants";
import type { BenefitPillar, BenefitPillarKey, IngredientStat } from "@/lib/types";
import { cx } from "@/lib/cx";

interface IngredientSankeyProps {
  ingredients: IngredientStat[];
  pillars: BenefitPillar[];
  selectedIngredient: string | null;
  onSelectIngredient: (name: string) => void;
}

/* Interactive 16-Ingredient -> 8-Benefit Bipartite Flow Diagram.
 * - Clean sentence-case headers anchored inside safe viewBox margins (zero clipping)
 * - Smooth opacity highlighting on hover/selection
 * - Segmented motion spring switch between Top 16 most used & 16 functional highlights */
export function IngredientSankey({
  ingredients,
  pillars,
  selectedIngredient,
  onSelectIngredient,
}: IngredientSankeyProps) {
  const [mode, setMode] = useState<"top" | "functional">("top");
  const [hoverNode, setHoverNode] = useState<{ side: "ing" | "pil"; id: string } | null>(null);
  const [lockedPillar, setLockedPillar] = useState<BenefitPillarKey | null>(null);
  const reduced = usePrefersReducedMotion();

  const shownIngredients = useMemo(() => {
    if (mode === "top") return ingredients.slice(0, 16);
    const byName = new Map(ingredients.map((i) => [i.name, i]));
    const picked = FUNCTIONAL_HIGHLIGHTS.map((name) => byName.get(name)).filter(
      (x): x is IngredientStat => Boolean(x)
    );
    return picked.length >= 12 ? picked : ingredients.slice(0, 16);
  }, [ingredients, mode]);

  const layout = useMemo(() => {
    const W = 1080;
    const H = 600;
    const topY = 44;
    const bottomY = H - 20;
    const availH = bottomY - topY;
    const leftBarX = 248;
    const rightBarX = W - 216;
    const barW = 10;

    // Build weighted links (top 3 pillars per ingredient)
    const links: Array<{
      id: string;
      ing: string;
      pillar: BenefitPillarKey;
      weight: number;
    }> = [];

    for (const ing of shownIngredients) {
      const tops = ing.top_benefits.slice(0, 3);
      for (const b of tops) {
        if (b.weight > 0) {
          links.push({
            id: `${ing.name}__${b.pillar}`,
            ing: ing.name,
            pillar: b.pillar,
            weight: b.weight,
          });
        }
      }
    }

    const ingTotals = new Map<string, number>();
    const pilTotals = new Map<BenefitPillarKey, number>();
    for (const l of links) {
      ingTotals.set(l.ing, (ingTotals.get(l.ing) ?? 0) + l.weight);
      pilTotals.set(l.pillar, (pilTotals.get(l.pillar) ?? 0) + l.weight);
    }

    const leftGap = 8;
    const leftTotalW = shownIngredients.reduce((s, i) => s + Math.max(4, ingTotals.get(i.name) ?? 4), 0);
    const leftScale = (availH - leftGap * Math.max(0, shownIngredients.length - 1)) / Math.max(1, leftTotalW);

    let yL = topY;
    const leftNodes = shownIngredients.map((ing) => {
      const wt = Math.max(4, ingTotals.get(ing.name) ?? 4);
      const h = Math.max(16, wt * leftScale);
      const node = { ing, y: yL, h, cursor: yL };
      yL += h + leftGap;
      return node;
    });

    // Normalize left column vertically if min heights stretched slightly
    const actualLeftSpan = yL - leftGap - topY;
    const leftFix = actualLeftSpan > availH ? availH / actualLeftSpan : 1;
    if (leftFix < 1) {
      let cur = topY;
      for (const n of leftNodes) {
        n.y = cur;
        n.h = n.h * leftFix;
        n.cursor = cur;
        cur += n.h + leftGap * leftFix;
      }
    }

    const rightGap = 14;
    const rightTotalW = pillars.reduce((s, p) => s + Math.max(4, pilTotals.get(p.key) ?? 4), 0);
    const rightScale = (availH - rightGap * Math.max(0, pillars.length - 1)) / Math.max(1, rightTotalW);

    let yR = topY;
    const rightNodes = pillars.map((p) => {
      const wt = Math.max(4, pilTotals.get(p.key) ?? 4);
      const h = Math.max(24, wt * rightScale);
      const node = { pillar: p, y: yR, h, cursor: yR };
      yR += h + rightGap;
      return node;
    });

    const actualRightSpan = yR - rightGap - topY;
    const rightFix = actualRightSpan > availH ? availH / actualRightSpan : 1;
    if (rightFix < 1) {
      let cur = topY;
      for (const n of rightNodes) {
        n.y = cur;
        n.h = n.h * rightFix;
        n.cursor = cur;
        cur += n.h + rightGap * rightFix;
      }
    }

    const leftByName = new Map(leftNodes.map((n) => [n.ing.name, n]));
    const rightByKey = new Map(rightNodes.map((n) => [n.pillar.key, n]));

    const ribbons = links.map((l) => {
      const ln = leftByName.get(l.ing)!;
      const rn = rightByKey.get(l.pillar)!;
      const lt = Math.max(4, ingTotals.get(l.ing) ?? 4);
      const rt = Math.max(4, pilTotals.get(l.pillar) ?? 4);
      const lh = (l.weight / lt) * ln.h;
      const rh = (l.weight / rt) * rn.h;
      const sy = ln.cursor + lh / 2;
      const ty = rn.cursor + rh / 2;
      ln.cursor += lh;
      rn.cursor += rh;
      const x0 = leftBarX + barW;
      const x1 = rightBarX;
      const midX = (x0 + x1) / 2;
      const path = `M ${x0},${sy.toFixed(1)} C ${midX.toFixed(1)},${sy.toFixed(1)} ${midX.toFixed(1)},${ty.toFixed(1)} ${x1},${ty.toFixed(1)}`;
      return {
        ...l,
        path,
        thickness: Math.max(2, Math.min(lh, rh) * 0.82),
      };
    });

    return { W, H, leftBarX, rightBarX, barW, leftNodes, rightNodes, ribbons };
  }, [shownIngredients, pillars]);

  const activeFilter =
    hoverNode ??
    (lockedPillar
      ? { side: "pil" as const, id: lockedPillar }
      : selectedIngredient
        ? { side: "ing" as const, id: selectedIngredient }
        : null);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-md font-bold text-text">Ingredients to benefits</h2>

        <div className="flex flex-wrap items-center gap-2">
          {lockedPillar && (
            <button
              type="button"
              onClick={() => setLockedPillar(null)}
              className="pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-sunken px-3 text-xs font-semibold text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover"
            >
              <span
                className="swatch-bar"
                style={{ background: PILLAR_COLOR[lockedPillar] }}
              />
              <span>{lockedPillar}</span>
              <X aria-hidden="true" className="h-3.5 w-3.5 text-muted" strokeWidth={2} />
            </button>
          )}
          <div
            role="radiogroup"
            aria-label="Ingredient set"
            className="inline-flex h-control-sm items-center rounded-pill border border-border bg-sunken p-0.5"
          >
          {(
            [
              ["top", "Top 16 most used"],
              ["functional", "16 functional highlights"],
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
                    layoutId="sankey-mode-pill"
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
      </div>

      <div className="min-w-0 overflow-x-auto">
        <svg
          viewBox={`0 0 ${layout.W} ${layout.H}`}
          className="block h-auto w-full min-w-[760px]"
          role="img"
          aria-label="Ingredient to health benefit flow diagram"
        >
          {/* Sentence-case column headings aligned safely inside viewBox */}
          <text
            x={12}
            y={22}
            textAnchor="start"
            style={{ fontSize: "12px", fontWeight: 600, fill: "var(--text-muted)" }}
          >
            Top ingredients
          </text>
          <text
            x={layout.rightBarX + layout.barW + 14}
            y={22}
            textAnchor="start"
            style={{ fontSize: "12px", fontWeight: 600, fill: "var(--text-muted)" }}
          >
            Benefit pillars
          </text>

          {/* Curved Bezier ribbons */}
          <g>
            {layout.ribbons.map((rb) => {
              const isMatch =
                !activeFilter ||
                (activeFilter.side === "ing" && activeFilter.id === rb.ing) ||
                (activeFilter.side === "pil" && activeFilter.id === rb.pillar);

              return (
                <path
                  key={rb.id}
                  d={rb.path}
                  fill="none"
                  stroke={PILLAR_COLOR[rb.pillar]}
                  strokeWidth={isMatch && activeFilter ? rb.thickness + 1 : rb.thickness}
                  strokeOpacity={activeFilter ? (isMatch ? 0.62 : 0.06) : 0.24}
                  style={{ transition: "stroke-opacity 180ms ease, stroke-width 180ms ease" }}
                />
              );
            })}
          </g>

          {/* Left ingredient nodes */}
          <g>
            {layout.leftNodes.map((n) => {
              const isSelected = selectedIngredient === n.ing.name;
              const isHot =
                isSelected ||
                (hoverNode?.side === "ing" && hoverNode.id === n.ing.name);
              const isDim =
                activeFilter &&
                activeFilter.side === "ing" &&
                activeFilter.id !== n.ing.name;

              return (
                <g
                  key={n.ing.name}
                  className="cursor-pointer"
                  opacity={isDim ? 0.45 : 1}
                  style={{ transition: "opacity 180ms ease" }}
                  onPointerEnter={() => setHoverNode({ side: "ing", id: n.ing.name })}
                  onPointerLeave={() => setHoverNode(null)}
                  onClick={() => {
                    setLockedPillar(null);
                    onSelectIngredient(n.ing.name);
                  }}
                >
                  <rect
                    x={layout.leftBarX}
                    y={n.y}
                    width={layout.barW}
                    height={n.h}
                    rx={3}
                    fill={isHot ? "var(--primary)" : "var(--chart-axis)"}
                  />
                  <text
                    x={layout.leftBarX - 10}
                    y={n.y + n.h / 2 + 4}
                    textAnchor="end"
                    style={{
                      fontSize: "12px",
                      fontWeight: isHot ? 700 : 500,
                      fill: isHot ? "var(--text)" : "var(--text-muted)",
                    }}
                  >
                    {n.ing.name.length > 26 ? `${n.ing.name.slice(0, 25)}…` : n.ing.name}{" "}
                    <tspan
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "12px",
                        fill: "var(--text-muted)",
                      }}
                    >
                      ({n.ing.menu_count})
                    </tspan>
                  </text>
                </g>
              );
            })}
          </g>

          {/* Right benefit pillar nodes */}
          <g>
            {layout.rightNodes.map((n) => {
              const isLocked = lockedPillar === n.pillar.key;
              const isHot =
                isLocked || (hoverNode?.side === "pil" && hoverNode.id === n.pillar.key);
              const isDim =
                activeFilter &&
                activeFilter.side === "pil" &&
                activeFilter.id !== n.pillar.key;
              return (
                <g
                  key={n.pillar.key}
                  className="cursor-pointer transition-opacity duration-150"
                  opacity={isDim ? 0.45 : 1}
                  onPointerEnter={() => setHoverNode({ side: "pil", id: n.pillar.key })}
                  onPointerLeave={() => setHoverNode(null)}
                  onClick={() =>
                    setLockedPillar((cur) => (cur === n.pillar.key ? null : n.pillar.key))
                  }
                >
                  <rect
                    x={layout.rightBarX}
                    y={n.y}
                    width={layout.barW}
                    height={n.h}
                    rx={3}
                    fill={PILLAR_COLOR[n.pillar.key]}
                  />
                  <text
                    x={layout.rightBarX + layout.barW + 14}
                    y={n.y + n.h / 2 + 4}
                    textAnchor="start"
                    style={{
                      fontSize: "12px",
                      fontWeight: isHot ? 700 : 600,
                      fill: "var(--text)",
                    }}
                  >
                    {n.pillar.short}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
