"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Bookmark, ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { BottlePhoto } from "@/components/ui/BottlePhoto";
import { MorphingRadar } from "@/components/charts/MorphingRadar";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import { EASE_OUT, PILLAR_COLOR } from "@/lib/constants";
import type { BenefitPillar, RejuveMenu } from "@/lib/types";
import { cx } from "@/lib/cx";

interface MenuDetailDialogProps {
  menu: RejuveMenu | null;
  pillars: BenefitPillar[];
  compareIds: string[];
  positionLabel?: string;
  hasPrev: boolean;
  hasNext: boolean;
  onStep: (delta: -1 | 1) => void;
  onClose: () => void;
  onToggleCompare: (id: string) => void;
  onFilterIngredient: (ing: string) => void;
}

/* Focus-managed 100% opaque Detail Dialog (ui-satung):
 * - Zero placeholder cells: hides photo box, calories, sizes, or official claim whenever absent
 * - ArrowLeft / ArrowRight step cleanly through drinks with live Radar morphing */
export function MenuDetailDialog({
  menu,
  pillars,
  compareIds,
  positionLabel,
  hasPrev,
  hasNext,
  onStep,
  onClose,
  onToggleCompare,
  onFilterIngredient,
}: MenuDetailDialogProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const phone = useMediaQuery(PHONE_QUERY);
  const isOpen = menu !== null;

  useEffect(() => {
    if (isOpen) {
      if (!triggerRef.current) {
        triggerRef.current = document.activeElement as HTMLElement | null;
      }
      const mainEl = document.getElementById("main-shell");
      if (mainEl) mainEl.setAttribute("inert", "");
      requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
      return () => {
        mainEl?.removeAttribute("inert");
      };
    } else {
      const mainEl = document.getElementById("main-shell");
      if (mainEl) mainEl.removeAttribute("inert");
      triggerRef.current?.focus({ preventScroll: true });
      triggerRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && hasPrev) {
        e.preventDefault();
        onStep(-1);
      } else if (e.key === "ArrowRight" && hasNext) {
        e.preventDefault();
        onStep(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu, hasPrev, hasNext, onClose, onStep]);

  const inCompare = menu ? compareIds.includes(menu.id) : false;

  return (
    <AnimatePresence>
      {menu && (
        <motion.div
          key="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.08 : 0.16, ease: EASE_OUT }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          style={{ backgroundColor: "var(--scrim)" }}
          data-scroll-lock
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
        >
          <motion.div
            key="dialog-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-dialog-title"
            initial={
              reduced
                ? { opacity: 0 }
                : phone
                  ? { y: "100%", opacity: 1 }
                  : { opacity: 0, scale: 0.97, y: 8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduced
                ? { opacity: 0 }
                : phone
                  ? { y: "100%", opacity: 1 }
                  : { opacity: 0, scale: 0.98, y: 4 }
            }
            transition={{ duration: reduced ? 0.08 : phone ? 0.24 : 0.18, ease: EASE_OUT }}
            style={{ backgroundColor: "var(--surface)", isolation: "isolate" }}
            className="flex max-h-[calc(100dvh_-_var(--safe-t)_-_20px)] w-full max-w-[860px] flex-col overflow-hidden rounded-t-floating border border-border bg-surface shadow-floating sm:max-h-[90dvh] sm:rounded-floating"
          >
            {/* Subtle phone bottom-sheet grabber */}
            <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-pill bg-border sm:hidden" />

            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-surface py-3 pr-3 pl-5 sm:flex-wrap sm:px-6 sm:py-4">
              <div className="min-w-0">
                <h2
                  id="detail-dialog-title"
                  ref={headingRef}
                  tabIndex={-1}
                  className="allo-display truncate text-lg font-extrabold text-text outline-none"
                >
                  {menu.name}
                </h2>
                <p className="truncate text-xs text-muted">
                  {menu.category}, {menu.subline}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {positionLabel && (
                  <span className="hidden font-mono text-xs text-muted sm:inline">
                    {positionLabel}
                  </span>
                )}
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => onStep(-1)}
                  aria-label="Previous drink"
                  className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill border border-control-edge bg-surface text-text disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => onStep(1)}
                  aria-label="Next drink"
                  className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill border border-control-edge bg-surface text-text disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <Link
                  href={`/drink/${menu.id}`}
                  onClick={onClose}
                  className="pressable hidden h-control-sm items-center gap-1 rounded-pill bg-primary px-3.5 text-xs font-semibold text-on-primary whitespace-nowrap sm:inline-flex"
                >
                  <span>Full page</span>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
                <button
                  type="button"
                  onClick={() => onToggleCompare(menu.id)}
                  aria-pressed={inCompare}
                  className={cx(
                    "pressable hidden h-control-sm cursor-pointer items-center gap-1.5 rounded-pill border px-3.5 text-sm font-semibold whitespace-nowrap sm:inline-flex",
                    inCompare
                      ? "border-mark bg-mark-soft text-mark"
                      : "border-border bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover"
                  )}
                >
                  <Bookmark
                    aria-hidden="true"
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    fill={inCompare ? "currentColor" : "none"}
                  />
                  <span>{inCompare ? "In compare" : "Compare"}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill border border-control-edge bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-text"
                >
                  <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="grid grid-cols-[minmax(0,1fr)] min-h-0 gap-6 overflow-y-auto overscroll-contain bg-surface p-5 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
              {/* Left: Photo (only when real) + Facts (only known values) + Ingredients + Nutrients */}
              <div className="grid content-start gap-5">
                <div className="flex flex-wrap items-start gap-4">
                  {menu.image && (
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={menu.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduced ? 0.06 : 0.14, ease: EASE_OUT }}
                      >
                        <BottlePhoto menu={menu} size="detail" priority />
                      </motion.div>
                    </AnimatePresence>
                  )}

                  <div className="grid min-w-[120px] flex-1 gap-3 sm:min-w-[160px]">
                    <div className="border-l border-border pl-3">
                      <div className="text-xs text-muted">Status</div>
                      <div className="text-sm font-semibold text-text">
                        {menu.availability_status}
                      </div>
                    </div>
                    {menu.sizes_ml && (
                      <div className="border-l border-border pl-3">
                        <div className="text-xs text-muted">Sizes</div>
                        <div className="text-sm font-semibold text-text">
                          <span className="font-mono">{menu.sizes_ml.join(", ")}</span> ml
                        </div>
                      </div>
                    )}
                    {menu.calories_250ml !== null && (
                      <div className="border-l border-border pl-3">
                        <div className="text-xs text-muted">Calories (250 ml)</div>
                        <div className="text-sm font-semibold text-text">
                          <span className="font-mono">{menu.calories_250ml}</span> kcal
                        </div>
                      </div>
                    )}
                    <div className="border-l border-border pl-3">
                      <div className="text-xs text-muted">Profile</div>
                      <div className="text-sm font-semibold text-text">
                        {[
                          menu.is_plant_based ? "Plant-based" : "Contains dairy / whey",
                          menu.has_spices ? "spiced" : null,
                          menu.is_high_protein ? "high protein" : null,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <h3 className="mb-2 text-xs font-semibold text-muted">Ingredients</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {menu.ingredients.map((ing, i) => {
                      const canon = menu.canonical_ingredients[i] ?? ing;
                      return (
                        <button
                          key={ing}
                          type="button"
                          onClick={() => {
                            onFilterIngredient(canon);
                            onClose();
                          }}
                          className="pressable inline-flex h-chip max-w-full cursor-pointer items-center rounded-pill border border-border bg-surface px-3 text-xs font-medium text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken"
                        >
                          <span className="truncate">{ing}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <h3 className="mb-2 text-xs font-semibold text-muted">Key nutrients</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {menu.key_nutrients.map((kn) => (
                      <span
                        key={kn}
                        className="inline-flex h-chip max-w-full items-center rounded-pill bg-sunken px-3 text-xs font-medium text-text"
                      >
                        <span className="truncate">{kn}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <h3 className="mb-1 text-xs font-semibold text-muted">Taste</h3>
                  <p className="text-sm text-text">{menu.taste_profile}</p>
                </div>
              </div>

              {/* Right: Radar + Official claim (only if published) + Nutrition notes */}
              <div className="grid content-start gap-5">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs text-muted">
                    <span className="font-semibold text-text">Benefits</span>
                    <span className="font-mono">{menu.total_benefit_score} / 40</span>
                  </div>
                  <MorphingRadar
                    pillars={pillars}
                    series={[
                      {
                        menu,
                        color: PILLAR_COLOR[menu.top_benefit] ?? "var(--chart-1)",
                      },
                    ]}
                    size={280}
                    ariaLabel={`${menu.name} benefit radar`}
                  />
                </div>

                <div className="grid gap-4 border-t border-border pt-4">
                  {menu.official_claim && (
                    <div>
                      <h3 className="mb-1 text-xs font-semibold text-muted">
                        Official Re.juve claim
                      </h3>
                      <p className="text-sm text-text">{menu.official_claim}</p>
                    </div>
                  )}

                  <div className={menu.official_claim ? "border-t border-border pt-3" : undefined}>
                    <h3 className="mb-1 text-xs font-semibold text-muted">Nutrition context</h3>
                    <p className="text-sm text-muted">{menu.ingredient_notes}</p>
                  </div>

                  {menu.image?.source_url && (
                    <div className="border-t border-border pt-3 text-xs">
                      <a
                        href={menu.image.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-text underline decoration-border underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-text"
                      >
                        <span>View on rejuve.co.id</span>
                        <ExternalLink aria-hidden="true" className="h-3 w-3" strokeWidth={1.75} />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Phones: the two actions sit under the thumb instead of crowding the title */}
            <div className="flex shrink-0 gap-2 border-t border-border bg-surface px-5 pt-3 pb-[calc(12px_+_var(--safe-b))] sm:hidden">
              <button
                type="button"
                onClick={() => onToggleCompare(menu.id)}
                aria-pressed={inCompare}
                className={cx(
                  "pressable inline-flex h-control flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-pill border text-base font-semibold whitespace-nowrap",
                  inCompare ? "border-mark bg-mark-soft text-mark" : "border-control-edge bg-surface text-text"
                )}
              >
                <Bookmark
                  aria-hidden="true"
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  fill={inCompare ? "currentColor" : "none"}
                />
                <span>{inCompare ? "In compare" : "Compare"}</span>
              </button>
              <Link
                href={`/drink/${menu.id}`}
                onClick={onClose}
                className="pressable inline-flex h-control flex-1 items-center justify-center gap-1.5 rounded-pill bg-primary text-base font-semibold whitespace-nowrap text-on-primary"
              >
                <span>Full page</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
