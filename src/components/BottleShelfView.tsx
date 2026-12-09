"use client";

import { motion } from "motion/react";
import { Bookmark } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { useSpotlightHandlers } from "@/lib/useSpotlight";
import { EASE_OUT, PILLAR_COMPACT } from "@/lib/constants";
import { cx } from "@/lib/cx";
import type { RejuveMenu } from "@/lib/types";

interface BottleShelfViewProps {
  menus: RejuveMenu[];
  compareIds: string[];
  onOpenDetail: (menu: RejuveMenu) => void;
  onToggleCompare: (id: string) => void;
}

/* Studio Bottle Gallery Wall ("Shelf" view on Menus):
 * - Visual-first gallery showcasing real studio photography edge-to-edge on crisp 1:1 tiles
 * - Botanical hairline indicator + subtle hover spotlight + instant click-to-inspect */
export function BottleShelfView({
  menus,
  compareIds,
  onOpenDetail,
  onToggleCompare,
}: BottleShelfViewProps) {
  const reduced = usePrefersReducedMotion();
  const spotlight = useSpotlightHandlers();

  const photographed = menus.filter((m) => Boolean(m.image));
  const list = photographed.length > 0 ? photographed : menus;

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {list.map((menu, i) => {
        const inCompare = compareIds.includes(menu.id);
        return (
          <motion.article
            key={menu.id}
            {...spotlight}
            initial={reduced || i >= 10 ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced || i >= 10
                ? { duration: 0 }
                : { duration: 0.24, delay: i * 0.02, ease: EASE_OUT }
            }
            className="fx-spotlight group relative flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover"
          >
            {/* Top botanical accent hairline */}
            <div
              aria-hidden="true"
              className="h-[3px] w-full"
              style={{ background: menu.drink_color }}
            />

            {/* Bottle visual */}
            {menu.image && (
              <button
                type="button"
                onClick={() => onOpenDetail(menu)}
                aria-label={`Inspect ${menu.name}`}
                className="relative aspect-square w-full cursor-pointer overflow-hidden bg-photo-matte"
              >
                <img
                  src={menu.image.local_path}
                  alt=""
                  width={640}
                  height={640}
                  loading={i < 8 ? "eager" : "lazy"}
                  className="h-full w-full object-cover object-center"
                />
                {menu.calories_250ml !== null && (
                  <span className="pointer-events-none absolute bottom-2 left-2 rounded-pill border border-border bg-surface px-2 py-0.5 text-xs text-text">
                    <span className="font-mono font-semibold">{menu.calories_250ml}</span> kcal
                  </span>
                )}
              </button>
            )}

            {/* Compact gallery plate */}
            <div className="flex items-start justify-between gap-2 p-3">
              <div className="grid min-w-0 gap-0.5">
                <button
                  type="button"
                  onClick={() => onOpenDetail(menu)}
                  className="truncate text-left text-sm font-bold text-text [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                >
                  {menu.name}
                </button>
                <span className="truncate text-xs text-muted">
                  {PILLAR_COMPACT[menu.top_benefit]}{" "}
                  <span className="font-mono font-semibold text-text">
                    {menu.benefit_scores[menu.top_benefit]}/5
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => onToggleCompare(menu.id)}
                aria-pressed={inCompare}
                aria-label={inCompare ? `Remove ${menu.name}` : `Compare ${menu.name}`}
                className={cx(
                  "pressable inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-pill border",
                  inCompare
                    ? "border-mark bg-mark-soft text-mark"
                    : "border-border bg-surface text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                )}
              >
                <Bookmark
                  aria-hidden="true"
                  className="h-3.5 w-3.5"
                  strokeWidth={1.75}
                  fill={inCompare ? "currentColor" : "none"}
                />
              </button>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}
