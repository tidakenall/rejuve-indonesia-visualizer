"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { EASE_OUT, PILLAR_COMPACT } from "@/lib/constants";
import { cx } from "@/lib/cx";
import type { BenefitPillarKey, RejuveMenu } from "@/lib/types";

interface MenuCardProps {
  menu: RejuveMenu;
  index: number;
  animateEntry: boolean;
  inCompare: boolean;
  onOpenDetail: (menu: RejuveMenu) => void;
  onToggleCompare: (id: string) => void;
  onSelectIngredient: (canonicalIngredient: string) => void;
}

/* Borderless Awwwards Shopcase Bottle Card:
 * - ZERO card borders, ZERO colored top lines, ZERO vertical color sticks, ZERO monospace
 * - Photographed bottles float seamlessly via mix-blend-multiply on soft warm alabaster
 * - Non-photographed menus render as clean borderless tonal typography blocks */
export function MenuCard({
  menu,
  index,
  animateEntry,
  inCompare,
  onOpenDetail,
  onToggleCompare,
  onSelectIngredient,
}: MenuCardProps) {
  const reduced = usePrefersReducedMotion();

  const topTwo = (Object.entries(menu.benefit_scores) as Array<[BenefitPillarKey, number]>)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2);

  const shouldStagger = animateEntry && !reduced && index < 8;

  return (
    <motion.article
      initial={shouldStagger ? { opacity: 0, y: 14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldStagger
          ? { duration: 0.3, delay: index * 0.025, ease: EASE_OUT }
          : { duration: 0 }
      }
      className="group relative flex min-w-0 flex-col gap-3.5 rounded-[24px] bg-surface p-5 transition-colors duration-250 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover"
    >
      {/* Top quiet meta + floating Compare icon */}
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted">
        <span className="truncate">{menu.category}</span>

        <button
          type="button"
          onClick={() => onToggleCompare(menu.id)}
          aria-pressed={inCompare}
          aria-label={inCompare ? `Remove ${menu.name} from compare` : `Compare ${menu.name}`}
          className={cx(
            "pressable inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-pill transition-colors",
            inCompare
              ? "bg-primary text-on-primary"
              : "bg-sunken/70 text-muted opacity-75 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-on-primary"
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

      {/* Borderless Floating Cutout Bottle — zero square seam on Alabaster, warm plinth on Obsidian */}
      {menu.image && (
        <Link
          href={`/drink/${menu.id}`}
          aria-label={`Explore ${menu.name}`}
          className="relative mx-auto flex aspect-square w-full max-w-[216px] items-center justify-center rounded-[18px] bg-bottle-plinth p-2 transition-transform duration-500 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-1.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
        >
          <img
            src={menu.image.local_path}
            alt=""
            width={640}
            height={640}
            loading={index < 6 ? "eager" : "lazy"}
            className="bottle-cutout h-full w-full object-contain"
          />
        </Link>
      )}

      {/* Clean Editorial Allo Typography */}
      <div className="grid min-w-0 gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="min-w-0 truncate text-[20px] leading-tight font-extrabold tracking-tight text-text">
            <Link href={`/drink/${menu.id}`}>
              {menu.name}
            </Link>
          </h3>
          {menu.calories_250ml !== null && (
            <span className="shrink-0 text-xs font-bold text-muted">{menu.calories_250ml} kcal</span>
          )}
        </div>

        {/* Clickable pure-text botanical ingredients */}
        <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-muted">
          {menu.ingredients.slice(0, 4).map((ing, i) => {
            const canon = menu.canonical_ingredients[i] ?? ing;
            return (
              <button
                key={`${ing}-${i}`}
                type="button"
                onClick={() => onSelectIngredient(canon)}
                className="cursor-pointer text-left [@media(hover:hover)_and_(pointer:fine)]:hover:text-text [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
              >
                {ing}
              </button>
            );
          })}
        </div>
      </div>

      {/* Whisper-minimal top 2 benefit bars (zero border clutter) */}
      <div className="mt-auto grid gap-1.5 pt-2">
        {topTwo.map(([key, score]) => (
          <div key={key} className="grid grid-cols-[90px_minmax(0,1fr)_24px] items-center gap-2 text-xs">
            <span className="truncate font-semibold text-text/80">{PILLAR_COMPACT[key]}</span>
            <span
              aria-hidden="true"
              className="relative block h-[3px] w-full overflow-hidden rounded-pill bg-sunken"
            >
              <span
                className="absolute inset-y-0 left-0 rounded-pill bg-primary"
                style={{ width: `${(score / 5) * 100}%` }}
              />
            </span>
            <span className="text-right font-bold text-muted">{score}/5</span>
          </div>
        ))}
      </div>

      {/* Minimal borderless bottom actions */}
      <div className="flex items-center justify-between pt-2 text-xs">
        <button
          type="button"
          onClick={() => onOpenDetail(menu)}
          className="cursor-pointer font-semibold text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
        >
          Quick peek
        </button>
        <Link
          href={`/drink/${menu.id}`}
          className="inline-flex items-center gap-1 font-bold text-text"
        >
          <span>Open</span>
          <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
        </Link>
      </div>
    </motion.article>
  );
}
