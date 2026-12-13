"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, ExternalLink, X } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import { EASE_OUT } from "@/lib/constants";

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
  totalMenus: number;
  photoCount: number;
  ingredientCount: number;
  onDownloadJson: () => void;
}

/* Quiet About & Sources dialog (patterns.md line 121):
 * Keeps methodology, caveats, attribution, and raw JSON export off the main page. */
export function AboutDialog({
  open,
  onClose,
  totalMenus,
  photoCount,
  ingredientCount,
  onDownloadJson,
}: AboutDialogProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const phone = useMediaQuery(PHONE_QUERY);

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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="about-backdrop"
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
            key="about-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-dialog-title"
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
            className="flex max-h-[calc(100dvh_-_var(--safe-t)_-_20px)] w-full max-w-[520px] flex-col overflow-hidden rounded-t-floating border border-border bg-surface shadow-floating sm:max-h-[calc(100dvh_-_32px)] sm:rounded-floating"
          >
            <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-pill bg-border sm:hidden" />

            <div className="flex shrink-0 items-center justify-between gap-3 pt-4 pr-4 pb-3 pl-5 sm:px-6 sm:pt-5">
              <h2
                id="about-dialog-title"
                ref={headingRef}
                tabIndex={-1}
                className="allo-brand text-md font-black text-text outline-none"
              >
                the side : rejuve menu lab
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close about dialog"
                className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill bg-sunken text-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-border"
              >
                <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="grid min-h-0 gap-4 overflow-y-auto overscroll-contain px-5 pb-[calc(24px_+_var(--safe-b))] text-sm text-muted sm:px-6 sm:pb-6">
              <div className="grid grid-cols-3 gap-3 rounded-[18px] bg-sunken p-4">
                <div>
                  <div className="text-xs text-muted">Menus</div>
                  <div className="text-num font-extrabold text-primary">{totalMenus}</div>
                </div>
                <div>
                  <div className="text-xs text-muted">Photos</div>
                  <div className="text-num font-extrabold text-primary">{photoCount}</div>
                </div>
                <div>
                  <div className="text-xs text-muted">Ingredients</div>
                  <div className="text-num font-extrabold text-primary">
                    {ingredientCount}
                  </div>
                </div>
              </div>

              <p>
                Menu names, ingredients, bottle sizes, official claims, and studio bottle photos come from{" "}
                <a
                  href="https://rejuve.co.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-semibold text-text underline decoration-border underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-text"
                >
                  <span>rejuve.co.id</span>
                  <ExternalLink aria-hidden="true" className="h-3 w-3" strokeWidth={1.75} />
                </a>{" "}
                and verified Indonesian menu listings for personal non-commercial reference.
              </p>

              <p>
                Benefit scores (0 to 5) are comparative analytical estimates derived from whole-ingredient composition and official positioning. Nutritional notes describe general dietary roles and are not medical advice.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-xs font-medium text-muted">
                  presented with love by semesta satu sembilan ❤️
                </span>
                <button
                  type="button"
                  onClick={onDownloadJson}
                  className="pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill bg-primary px-4 text-xs font-bold text-on-primary"
                >
                  <Download aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Download JSON</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
