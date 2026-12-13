"use client";

import { useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { EASE_OUT, PILLAR_COMPACT } from "@/lib/constants";
import { playTick } from "@/lib/sound";
import { cx } from "@/lib/cx";
import type { RejuveMenu } from "@/lib/types";

interface HoverRevealIndexProps {
  menus: RejuveMenu[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
}

/* Borderless Awwwards Hover-Image-Reveal Swiss Index (100% pure Allo, zero colored sticks):
 * - Hovering any row smoothly inverts ink & floats a borderless studio bottle preview beside the cursor */
export function HoverRevealIndex({
  menus,
  compareIds,
  onToggleCompare,
}: HoverRevealIndexProps) {
  const reduced = usePrefersReducedMotion();
  const [hoveredMenu, setHoveredMenu] = useState<RejuveMenu | null>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 26, mass: 0.55 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 26, mass: 0.55 });

  const prevX = useMotionValue(0);
  const tilt = useTransform([mouseX, prevX], ([curr, prev]) => {
    const diff = Number(curr) - Number(prev);
    return Math.max(-7, Math.min(7, diff * 0.25));
  });
  const smoothTilt = useSpring(tilt, { stiffness: 200, damping: 22 });

  const handleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    prevX.set(mouseX.get());
    mouseX.set(e.clientX);
    mouseY.set(e.clientY);
  };

  return (
    <div onPointerMove={handleMove} onPointerLeave={() => setHoveredMenu(null)} className="relative">
      {/* Floating cursor-tracking borderless studio bottle preview */}
      {!reduced && (
        <AnimatePresence>
          {hoveredMenu && hoveredMenu.image && (
            <motion.div
              aria-hidden="true"
              style={{
                x: smoothX,
                y: smoothY,
                rotate: smoothTilt,
              }}
              initial={{ opacity: 0, scale: 0.84 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.84 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="pointer-events-none fixed top-0 left-0 z-50 hidden translate-x-7 -translate-y-1/2 overflow-hidden rounded-[22px] bg-[#F5F3EE] p-3 shadow-[0_28px_54px_-16px_rgba(0,0,0,0.28)] lg:block"
            >
              <img
                src={hoveredMenu.image.local_path}
                alt=""
                width={640}
                height={640}
                className="bottle-cutout h-[230px] w-[230px] object-contain"
              />
              <div className="mt-1 flex items-baseline justify-between gap-2 px-1 text-xs font-bold text-[#111211]">
                <span className="truncate">{hoveredMenu.name}</span>
                <span className="shrink-0 opacity-60">
                  {hoveredMenu.calories_250ml !== null ? `${hoveredMenu.calories_250ml} kcal` : ""}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <ul>
        {menus.map((m, idx) => {
          const inCompare = compareIds.includes(m.id);
          return (
            <li
              key={m.id}
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse") return;
                setHoveredMenu(m);
                playTick(idx % 6);
              }}
              className="group relative border-b border-border/70 text-text transition-colors duration-150 first:border-t [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-on-primary"
            >
              <div
                className={cx(
                  "flex items-center justify-between gap-2 py-3 transition-[padding] duration-200 sm:gap-4 sm:py-5 sm:pr-6",
                  idx % 2 === 1 ? "sm:pl-14" : "sm:pl-6"
                )}
              >
                <Link
                  href={`/drink/${m.id}`}
                  className="flex min-w-0 flex-1 items-baseline gap-2 py-2 text-current sm:py-0 sm:gap-8"
                >
                  <span className="w-7 shrink-0 text-xs font-bold opacity-65 group-hover:opacity-75">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="allo-display min-w-0 text-lg sm:truncate leading-tight font-extrabold text-current sm:text-[32px]">
                    {m.name}
                  </span>
                  <span className="hidden truncate text-xs opacity-60 group-hover:opacity-80 xl:inline">
                    {m.ingredients.slice(0, 4).join(", ")}
                  </span>
                </Link>

                <div className="flex shrink-0 items-center gap-1 text-current sm:gap-6">
                  <span className="hidden text-xs font-medium opacity-65 group-hover:opacity-85 md:inline">
                    {m.category}
                  </span>
                  <span className="hidden text-xs font-semibold opacity-75 group-hover:opacity-90 sm:inline">
                    {PILLAR_COMPACT[m.top_benefit]} {m.benefit_scores[m.top_benefit]}/5
                  </span>
                  <span className="w-12 text-right text-sm font-extrabold text-current">
                    {m.total_benefit_score}/40
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleCompare(m.id)}
                    aria-pressed={inCompare}
                    aria-label={inCompare ? `Remove ${m.name}` : `Compare ${m.name}`}
                    className={cx(
                      "pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill text-current transition-opacity",
                      inCompare ? "opacity-100" : "opacity-70 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
                    )}
                  >
                    <Bookmark
                      aria-hidden="true"
                      className="h-4 w-4"
                      strokeWidth={1.75}
                      fill={inCompare ? "currentColor" : "none"}
                    />
                  </button>

                  <Link
                    href={`/drink/${m.id}`}
                    aria-label={`Open ${m.name}`}
                    className="hidden h-8 w-8 items-center justify-center text-current opacity-55 sm:inline-flex transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                  >
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
