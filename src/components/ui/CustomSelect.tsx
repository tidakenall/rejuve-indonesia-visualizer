"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { EASE_OUT } from "@/lib/constants";
import { cx } from "@/lib/cx";

export interface CustomSelectOption {
  value: string;
  label: string;
  meta?: string;
  swatch?: string;
}

interface CustomSelectProps {
  id?: string;
  ariaLabel: string;
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  size?: "sm" | "md";
  leadingDot?: string;
  className?: string;
}

/* ui-satung Custom Select:
 * - Zero native browser select arrows across macOS/Chromium/WebKit
 * - Single rotating Lucide ChevronDown, opaque 20px floating popover, full keyboard support */
export function CustomSelect({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  size = "md",
  leadingDot,
  className,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [focusIdx, setFocusIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const selected = options[selectedIndex] ?? options[0];

  const focusIdxRef = useRef(selectedIndex);
  focusIdxRef.current = focusIdx;

  useEffect(() => {
    if (open) setFocusIdx(selectedIndex);
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusIdx((i) => (options.length > 0 ? (i + 1) % options.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusIdx((i) => (options.length > 0 ? (i - 1 + options.length) % options.length : 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const opt = options[focusIdxRef.current];
        if (opt) {
          onChange(opt.value);
          setOpen(false);
        }
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, options, onChange]);

  return (
    <div ref={wrapRef} className={cx("relative", className)}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cx(
          "pressable flex w-full cursor-pointer items-center justify-between gap-2 rounded-field border border-control-edge bg-surface text-left font-semibold text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-text",
          size === "sm" ? "h-control-sm px-3 text-xs" : "h-control px-3.5 text-sm"
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {leadingDot && (
            <span
              aria-hidden="true"
              className="inline-block h-2 w-3.5 shrink-0 rounded-pill"
              style={{ backgroundColor: leadingDot }}
            />
          )}
          {selected?.swatch && (
            <span className="swatch-bar" style={{ background: selected.swatch }} />
          )}
          <span className="truncate">{selected?.label ?? "Select"}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className={cx(
            "h-4 w-4 shrink-0 text-muted transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label={ariaLabel}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: reduced ? 0.08 : 0.14, ease: EASE_OUT }}
            style={{ backgroundColor: "var(--surface)" }}
            className="absolute right-0 left-0 z-50 mt-1.5 max-h-[280px] min-w-[210px] overflow-y-auto overscroll-contain rounded-floating border border-border bg-surface p-1.5 shadow-floating"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isFocused = idx === focusIdx;
              return (
                <li key={opt.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onPointerEnter={() => setFocusIdx(idx)}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cx(
                      "pressable flex min-h-row w-full cursor-pointer items-center gap-2 rounded-field px-2.5 py-1.5 text-left text-xs transition-colors duration-150",
                      isSelected || isFocused
                        ? "bg-sunken text-text"
                        : "bg-surface text-text",
                      isSelected && "font-semibold"
                    )}
                  >
                    {opt.swatch && (
                      <span className="swatch-bar" style={{ background: opt.swatch }} />
                    )}
                    <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    {opt.meta && (
                      <span className="shrink-0 text-xs text-muted">{opt.meta}</span>
                    )}
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-primary"
                        strokeWidth={2}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
