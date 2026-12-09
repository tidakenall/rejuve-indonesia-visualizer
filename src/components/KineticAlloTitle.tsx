"use client";

import { useState, type PointerEvent as ReactPointerEvent } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { cx } from "@/lib/cx";

interface KineticAlloTitleProps {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}

/* Word-safe Per-letter Kinetic Allo Variable Font Typography:
 * - Wraps words in whitespace-nowrap so monumental headlines NEVER break mid-word
 * - Gliding a pointer swells nearby letters' Allo wght (740 -> 900) and ROND (0 -> 100) cleanly */
export function KineticAlloTitle({ text, as = "h2", className }: KineticAlloTitleProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const reduced = usePrefersReducedMotion();

  const words = text.split(" ");
  const totalChars = Math.max(1, text.length - 1);

  const handleMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = (e.clientX - rect.left) / Math.max(1, rect.width);
    setHoverIdx(frac * totalChars);
  };

  const Tag = as;
  let globalOffset = 0;

  return (
    <Tag
      aria-label={text}
      onPointerMove={handleMove}
      onPointerLeave={() => setHoverIdx(null)}
      className={cx("allo-display select-none", className)}
    >
      {words.map((word, wIdx) => {
        const wordStart = globalOffset;
        globalOffset += word.length + 1;
        return (
          <span key={`${word}-${wIdx}`} aria-hidden="true" className="mr-[0.22em] inline-block whitespace-nowrap last:mr-0">
            {Array.from(word).map((ch, cIdx) => {
              const i = wordStart + cIdx;
              let wght = 840;
              let rond = 0;
              let lift = 0;

              if (!reduced && hoverIdx !== null) {
                const dist = Math.abs(i - hoverIdx);
                const influence = Math.exp(-(dist * dist) / 3.8);
                wght = Math.round(740 + influence * 160);
                rond = Math.round(influence * 100);
                lift = -(influence * 3.5);
              }

              return (
                <span
                  key={cIdx}
                  style={{
                    fontVariationSettings: `"wght" ${wght}, "ROND" ${rond}`,
                    transform: lift !== 0 ? `translateY(${lift.toFixed(1)}px)` : undefined,
                    transition:
                      "font-variation-settings 160ms cubic-bezier(0.23,1,0.32,1), transform 160ms cubic-bezier(0.23,1,0.32,1)",
                  }}
                  className="inline-block"
                >
                  {ch}
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}
