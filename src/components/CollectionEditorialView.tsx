"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { TOUCH_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import { EASE_OUT, PILLAR_COMPACT } from "@/lib/constants";
import { playTick } from "@/lib/sound";
import { cx } from "@/lib/cx";
import type { BenefitPillarKey, RejuveMenu } from "@/lib/types";

interface CollectionEditorialViewProps {
  menus: RejuveMenu[];
}

const PILLAR_ORDER: BenefitPillarKey[] = [
  "Immunity & antioxidants",
  "Digestion & detox",
  "Skin & eye health",
  "Energy & muscle recovery",
  "Heart & blood circulation",
  "Hydration & electrolytes",
  "Anti-inflammatory & respiratory",
  "Metabolism & weight balance",
];

/* Subtle contained mineral stone pigments revealed by bottom-up architectural curtain on hover
 * (ZERO radial blur, ZERO bleeding shadows — strictly clipped inside each unified bay). */
function mineralCurtainForMenu(menu: RejuveMenu): string {
  const hay = `${menu.category} ${menu.ingredients.join(" ")}`.toLowerCase();
  if (
    hay.includes("beet") ||
    hay.includes("watermelon") ||
    hay.includes("strawberry") ||
    hay.includes("berry")
  ) {
    return "#F3E4E7";
  }
  if (
    hay.includes("turmeric") ||
    hay.includes("orange") ||
    hay.includes("carrot") ||
    hay.includes("pineapple") ||
    hay.includes("mango")
  ) {
    return "#F4EBD7";
  }
  if (
    hay.includes("cacao") ||
    hay.includes("coffee") ||
    hay.includes("almond") ||
    hay.includes("oat")
  ) {
    return "#ECE3D9";
  }
  return "#E7EEE1";
}

/* Unified Awwwards Swiss Architectural Collection (Obys Grids x SANTAL x Active Theory):
 * - Strictly unified 3-column grid: every studio bottle shares identical proportions, scale, and baseline
 * - ZERO bleeding shadows, ZERO radial glow blobs, ZERO ragged staggered offsets
 * - Technical hover choreography:
 *   1. Focus-spotlight dims non-hovered siblings smoothly to 0.48 opacity
 *   2. Crisp contained bottom-up clip-path mineral pigment curtain sweeps behind the bottle
 *   3. Free-floating bottle lifts cleanly via mix-blend-multiply with cropped background title
 *   4. Live 8-bar botanical potency micro-spectrum animates along the bay floor */
export function CollectionEditorialView({ menus }: CollectionEditorialViewProps) {
  const reduced = usePrefersReducedMotion();
  const touch = useMediaQuery(TOUCH_QUERY);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const studioMenus = menus.filter((m) => Boolean(m.image));
  const archiveMenus = menus.filter((m) => !m.image);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-16 sm:gap-24">
      {/* =================================================================
       * TIER 1: UNIFIED 3-COLUMN SWISS ARCHITECTURAL STUDIO BAYS
       * ================================================================= */}
      {studioMenus.length > 0 && (
        <div
          onPointerLeave={() => setHoveredId(null)}
          className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-16"
        >
          {studioMenus.map((menu, i) => {
            const isHovered = hoveredId === menu.id;
            const isDimmed = hoveredId !== null && !isHovered;
            const curtainBg = mineralCurtainForMenu(menu);
            const scores = PILLAR_ORDER.map((k) => menu.benefit_scores[k] ?? 0);

            return (
              <article
                key={menu.id}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  setHoveredId(menu.id);
                  playTick(i % 6);
                }}
                style={{
                  opacity: isDimmed ? 0.46 : 1,
                  transition: "opacity 280ms cubic-bezier(0.23, 1, 0.32, 1)",
                }}
                className="group relative flex min-w-0 flex-col"
              >
                {/* Unified Equal-Proportion Studio Bay — true transparent bottles directly on calm surface! */}
                <Link
                  href={`/drink/${menu.id}`}
                  aria-label={`Explore ${menu.name}`}
                  className="relative flex aspect-[4/4.2] w-full items-center justify-center overflow-hidden rounded-[20px] bg-bottle-plinth sm:rounded-[22px]"
                >
                  {/* Contained bottom-up clip-path mineral pigment curtain (revealed cleanly on desktop hover) */}
                  {!touch && (
                    <motion.div
                      aria-hidden="true"
                      initial={false}
                      animate={{
                        clipPath: isHovered
                          ? "inset(0% 0% 0% 0% round 22px)"
                          : "inset(100% 0% 0% 0% round 22px)",
                      }}
                      transition={
                        reduced ? { duration: 0.08 } : { duration: 0.42, ease: EASE_OUT }
                      }
                      style={{ backgroundColor: curtainBg }}
                      className="pointer-events-none absolute inset-0"
                    />
                  )}

                  {/* Contained cropped monumental Allo title sliding smoothly behind bottle on desktop hover */}
                  <motion.span
                    aria-hidden="true"
                    initial={false}
                    animate={{
                      opacity: isHovered ? 1 : 0,
                      y: isHovered ? 0 : 18,
                    }}
                    transition={
                      reduced ? { duration: 0.08 } : { duration: 0.36, ease: EASE_OUT }
                    }
                    className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden text-center text-[clamp(52px,5.2vw,84px)] leading-[0.86] font-black tracking-[-0.06em] whitespace-nowrap text-[#111211]/[0.075] select-none"
                  >
                    {menu.name}
                  </motion.span>

                  {/* True transparent cutout bottle (zero white box, zero blend hack!) */}
                  {menu.image && (
                    <div
                      className={cx(
                        "relative flex h-[78%] w-[78%] items-center justify-center transition-transform duration-500 ease-out",
                        !reduced && isHovered && "sm:-translate-y-2.5 sm:scale-[1.06]"
                      )}
                    >
                      <img
                        src={menu.image.local_path}
                        alt=""
                        width={800}
                        height={800}
                        loading={i < 6 ? "eager" : "lazy"}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}

                  {/* Live 8-Pillar Architectural Potency Micro-Spectrum rising cleanly on desktop hover only (clean & minimal on phones) */}
                  <div
                    aria-hidden="true"
                    className={cx(
                      "pointer-events-none absolute inset-x-5 bottom-4 hidden items-end justify-between gap-2 transition-opacity duration-300 sm:flex",
                      isHovered ? "opacity-100" : "opacity-0"
                    )}
                  >
                    <span className="truncate text-xs font-bold italic text-[#111211]/72">
                      {PILLAR_COMPACT[menu.top_benefit]} {menu.benefit_scores[menu.top_benefit]}/5
                    </span>
                    <div className="flex h-5 items-end gap-[3px]">
                      {scores.map((sc, idx) => (
                        <motion.span
                          key={idx}
                          initial={false}
                          animate={{
                            height: isHovered ? `${Math.max(20, (sc / 5) * 100)}%` : "15%",
                          }}
                          transition={
                            reduced
                              ? { duration: 0 }
                              : {
                                  duration: 0.34,
                                  delay: isHovered ? idx * 0.025 : 0,
                                  ease: EASE_OUT,
                                }
                          }
                          className="w-[3px] rounded-full bg-[#111211]/75"
                        />
                      ))}
                    </div>
                  </div>
                </Link>

                {/* Minimalist caption line — quiet single-line meta on mobile, full hairline readout on desktop */}
                <Link
                  href={`/drink/${menu.id}`}
                  className="mt-2.5 flex flex-col justify-between gap-0.5 text-text sm:mt-3 sm:flex-row sm:items-baseline sm:gap-3 sm:border-t sm:border-border sm:pt-3"
                >
                  <div className="flex min-w-0 items-baseline gap-2.5">
                    <span className="hidden shrink-0 text-xs font-bold text-muted sm:inline">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="min-w-0 truncate text-sm leading-snug font-extrabold tracking-[-0.02em] sm:text-[19px] sm:leading-tight sm:font-black sm:tracking-[-0.03em]">
                      {menu.name}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-muted sm:font-bold">
                      <span className="sm:hidden">
                        {PILLAR_COMPACT[menu.top_benefit]} {menu.benefit_scores[menu.top_benefit]}/5
                      </span>
                      <span className="hidden sm:inline">
                        {menu.calories_250ml !== null
                          ? `${menu.calories_250ml} kcal`
                          : `${menu.total_benefit_score}/40`}
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="hidden h-3.5 w-3.5 text-muted transition-transform duration-200 sm:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-text"
                      strokeWidth={2}
                    />
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {/* =================================================================
       * TIER 2: ULTRA-MINIMAL GRIDS BY OBYS ARCHIVE LEDGER
       * ================================================================= */}
      {archiveMenus.length > 0 && (
        <div className="grid gap-6">
          {studioMenus.length > 0 && (
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 className="allo-display text-[clamp(26px,3.6vw,44px)] leading-none font-black tracking-[-0.04em] text-text">
                Formulation{" "}
                <span className="font-normal italic text-muted">ledger</span>
              </h3>
              <span className="text-xs font-bold text-muted">{archiveMenus.length} recipes</span>
            </div>
          )}

          <ul>
            {archiveMenus.map((m, idx) => {
              const globalNum = studioMenus.length + idx + 1;
              return (
                <li
                  key={m.id}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") playTick(idx % 6);
                  }}
                  className="group relative border-b border-border/80 text-text transition-colors duration-150 first:border-t [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-on-primary"
                >
                  <Link
                    href={`/drink/${m.id}`}
                    className={cx(
                      "flex items-center justify-between gap-3 py-3.5 pr-1 text-current sm:gap-4 sm:py-4 transition-[padding] duration-200 sm:pr-6",
                      idx % 2 === 1 ? "sm:pl-16" : "sm:pl-5"
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-baseline gap-2 sm:gap-7">
                      <span className="w-6 shrink-0 text-xs font-bold opacity-65 group-hover:opacity-75">
                        {String(globalNum).padStart(2, "0")}
                      </span>
                      <span className="allo-display min-w-0 text-num sm:truncate leading-tight font-extrabold sm:text-[26px]">
                        {m.name}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:gap-5">
                      <span className="text-xs opacity-70 group-hover:opacity-90">
                        {PILLAR_COMPACT[m.top_benefit]} {m.benefit_scores[m.top_benefit]}/5
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-4 w-4 opacity-50 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                        strokeWidth={2}
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
