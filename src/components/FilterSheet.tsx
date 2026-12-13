"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, Check, RotateCcw, X } from "lucide-react";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import { EASE_OUT, PILLAR_COLOR, PILLAR_COMPACT } from "@/lib/constants";
import { cx } from "@/lib/cx";
import type { AvailabilityStatus, BenefitPillar, BenefitPillarKey } from "@/lib/types";

export type StatusFilter = "all" | AvailabilityStatus;
export type SortField = "featured" | "total" | "name" | "calories" | BenefitPillarKey;

interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  resultCount: number;
  pillars: BenefitPillar[];
  statusFilter: StatusFilter;
  onStatusChange: (v: StatusFilter) => void;
  benefitFilter: BenefitPillarKey | null;
  onBenefitChange: (v: BenefitPillarKey | null) => void;
  onlyPlant: boolean;
  onTogglePlant: () => void;
  onlySpiced: boolean;
  onToggleSpiced: () => void;
  onlyProtein: boolean;
  onToggleProtein: () => void;
  onlyPhotos: boolean;
  onTogglePhotos: () => void;
  sortField: SortField;
  sortDir: "asc" | "desc";
  onSortFieldChange: (v: SortField) => void;
  onToggleSortDir: () => void;
  onResetAll: () => void;
  activeCount: number;
}

const STATUS_ITEMS: Array<{ id: StatusFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "Active", label: "Active" },
  { id: "Seasonal / limited", label: "Seasonal" },
  { id: "Archive / legacy", label: "Archive" },
];

/* ui-satung slide-over Filter Sheet (patterns.md lines 63-73):
 * - 380px right drawer, bottom sheet on phones, 100% opaque bg-surface
 * - Every change applies immediately; footer closes or clears all */
export function FilterSheet({
  open,
  onClose,
  resultCount,
  pillars,
  statusFilter,
  onStatusChange,
  benefitFilter,
  onBenefitChange,
  onlyPlant,
  onTogglePlant,
  onlySpiced,
  onToggleSpiced,
  onlyProtein,
  onToggleProtein,
  onlyPhotos,
  onTogglePhotos,
  sortField,
  sortDir,
  onSortFieldChange,
  onToggleSortDir,
  onResetAll,
  activeCount,
}: FilterSheetProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const phone = useMediaQuery(PHONE_QUERY);
  const offstage = phone ? { x: 0, y: "100%" } : { x: 380, y: 0 };

  useEffect(() => {
    if (open) {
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
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const sortOptions: CustomSelectOption[] = [
    { value: "featured", label: "Featured" },
    { value: "total", label: "Benefit score" },
    { value: "name", label: "Name" },
    { value: "calories", label: "Calories (250 ml)" },
    ...pillars.map((p) => ({
      value: p.key,
      label: p.short,
      swatch: PILLAR_COLOR[p.key],
    })),
  ];

  const dirLabel =
    sortField === "name"
      ? sortDir === "asc"
        ? "A to Z"
        : "Z to A"
      : sortDir === "desc"
        ? "High to low"
        : "Low to high";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="filter-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.08 : 0.16, ease: EASE_OUT }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          style={{ backgroundColor: "var(--scrim)" }}
          data-scroll-lock
          className="fixed inset-0 z-[60] flex justify-end max-sm:items-end"
        >
          <motion.aside
            key="filter-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-sheet-title"
            initial={reduced ? { opacity: 0 } : offstage}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : offstage}
            transition={{ duration: reduced ? 0.08 : 0.24, ease: EASE_OUT }}
            style={{ backgroundColor: "var(--surface)", isolation: "isolate" }}
            className="flex max-h-[calc(100dvh_-_var(--safe-t)_-_20px)] w-full flex-col rounded-t-floating border-border sm:h-full sm:max-h-none sm:max-w-[380px] sm:rounded-l-floating sm:rounded-tr-none sm:border-l bg-surface shadow-floating"
          >
            {/* Subtle phone bottom-sheet grabber */}
            <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-pill bg-border sm:hidden" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5 sm:py-4">
              <h2
                id="filter-sheet-title"
                ref={headingRef}
                tabIndex={-1}
                className="text-md font-bold text-text outline-none"
              >
                Filters
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close filters"
                className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill border border-control-edge bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-text"
              >
                <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Sections separated by hairlines */}
            <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto overscroll-contain px-5 py-5 max-sm:min-h-[360px]">
              {/* Sort */}
              <div className="grid gap-2">
                <span className="text-xs font-semibold text-muted">Sort</span>
                <div className="flex items-center gap-2">
                  <CustomSelect
                    ariaLabel="Sort menus"
                    size="sm"
                    value={sortField}
                    options={sortOptions}
                    onChange={(v) => onSortFieldChange(v as SortField)}
                    className="flex-1"
                  />
                  {sortField !== "featured" && (
                    <button
                      type="button"
                      onClick={onToggleSortDir}
                      className="pressable inline-flex h-control-sm shrink-0 cursor-pointer items-center gap-1 rounded-pill border border-control-edge bg-surface px-3 text-xs font-semibold text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-text"
                    >
                      {sortDir === "asc" ? (
                        <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                      ) : (
                        <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                      <span>{dirLabel}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Benefit focus (score >= 4/5) */}
              <div className="grid gap-2 border-t border-border pt-4">
                <span className="text-xs font-semibold text-muted">Strong benefit (4 or 5)</span>
                <div className="flex flex-wrap gap-1.5">
                  {pillars.map((p) => {
                    const active = benefitFilter === p.key;
                    return (
                      <button
                        key={p.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onBenefitChange(active ? null : p.key)}
                        className={cx(
                          "pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill border px-3 text-xs font-semibold",
                          active
                            ? "border-primary bg-primary text-on-primary"
                            : "border-border bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken"
                        )}
                      >
                        {active ? (
                          <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                        ) : (
                          <span className="swatch-bar" style={{ background: PILLAR_COLOR[p.key] }} />
                        )}
                        <span>{PILLAR_COMPACT[p.key]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Diet & preferences */}
              <div className="grid gap-2 border-t border-border pt-4">
                <span className="text-xs font-semibold text-muted">Diet & display</span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["Plant-based", onlyPlant, onTogglePlant],
                      ["Spiced & herbal", onlySpiced, onToggleSpiced],
                      ["High protein", onlyProtein, onToggleProtein],
                      ["With photo only", onlyPhotos, onTogglePhotos],
                    ] as const
                  ).map(([label, active, toggle]) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={active}
                      onClick={toggle}
                      className={cx(
                        "pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill border px-3 text-xs font-semibold",
                        active
                          ? "border-primary bg-primary text-on-primary"
                          : "border-border bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken"
                      )}
                    >
                      {active && <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />}
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div className="grid gap-2 border-t border-border pt-4">
                <span className="text-xs font-semibold text-muted">Availability</span>
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_ITEMS.map((item) => {
                    const active = statusFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onStatusChange(item.id)}
                        className={cx(
                          "pressable inline-flex h-control-sm cursor-pointer items-center rounded-pill border px-3 text-xs font-semibold",
                          active
                            ? "border-primary bg-primary text-on-primary"
                            : "border-border bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken"
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-border px-5 pt-4 pb-[calc(16px_+_var(--safe-b))]">
              <button
                type="button"
                disabled={activeCount === 0}
                onClick={onResetAll}
                className="pressable inline-flex h-control cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-surface px-4 text-xs font-semibold text-text disabled:cursor-not-allowed disabled:opacity-40 [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Clear all</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="pressable inline-flex h-control flex-1 cursor-pointer items-center justify-center rounded-pill bg-primary px-4 text-sm font-semibold text-on-primary"
              >
                Show {resultCount} {resultCount === 1 ? "drink" : "drinks"}
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
