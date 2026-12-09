"use client";

import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { OutlineWord } from "@/components/brand/OutlineWord";
import { MorphingRadar } from "@/components/charts/MorphingRadar";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { EASE_OUT, PILLAR_COLOR, UI_SPRING } from "@/lib/constants";
import type { BenefitPillar, RejuveMenu } from "@/lib/types";
import { cx } from "@/lib/cx";

interface BottleSpotlightProps {
  menus: RejuveMenu[];
  pillars: BenefitPillar[];
  onOpenDetail: (menu: RejuveMenu) => void;
}

const CYCLE_MS = 6500;

/* Tight, zero-filler editorial studio spotlight:
 * - Compact vertical rhythm so the category bar + Menus grid sit visible right below on 1440x900
 * - Subtle ±4deg spring 3D tilt, horizontal swipe, directional clip-wipe, Allo OutlineWord, live morphing Radar
 * - SSR-safe initial <img> mount (no transform:none hydration drift) */
export function BottleSpotlight({ menus, pillars, onOpenDetail }: BottleSpotlightProps) {
  const [{ index, prevIndex, direction }, setSlide] = useState<{
    index: number;
    prevIndex: number | null;
    direction: 1 | -1;
  }>({
    index: 0,
    prevIndex: null,
    direction: 1,
  });
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const reduced = usePrefersReducedMotion();

  const normX = useMotionValue(0);
  const normY = useMotionValue(0);
  const smoothX = useSpring(normX, { stiffness: 260, damping: 28, mass: 0.6 });
  const smoothY = useSpring(normY, { stiffness: 260, damping: 28, mass: 0.6 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-4, 4]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4, -4]);

  const handleStageMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    normX.set((e.clientX - rect.left) / rect.width - 0.5);
    normY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleStageLeave = () => {
    normX.set(0);
    normY.set(0);
  };

  const total = menus.length;
  const running = !paused && !hovered && !focused && !tabHidden && !reduced && total > 1;

  const go = useCallback(
    (nextRaw: number, dirOverride?: 1 | -1) => {
      if (total === 0) return;
      const next = ((nextRaw % total) + total) % total;
      setSlide((cur) => {
        if (cur.index === next) return cur;
        const dir = dirOverride ?? (next > cur.index ? 1 : -1);
        return { index: next, prevIndex: cur.index, direction: dir };
      });
    },
    [total]
  );

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  if (total === 0) return null;

  const active = menus[index];
  const previous = prevIndex !== null ? menus[prevIndex] : null;
  const primaryColor = PILLAR_COLOR[active.top_benefit] ?? "var(--chart-1)";
  const incomingClip =
    direction === 1 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)";

  return (
    <section
      aria-label="Featured Re.juve bottles"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      className="min-w-0 overflow-hidden rounded-card border border-border bg-surface shadow-card"
    >
      {/* Compact top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="allo-display text-lg font-extrabold text-text">
            Cold{" "}
            <OutlineWord
              weight={0.032}
              className="allo-outline-word px-1 text-text"
              style={{ fontSize: "22px", lineHeight: "26px" }}
            >
              pressed
            </OutlineWord>{" "}
            picks
          </h2>
          <span className="font-mono text-xs text-muted">
            {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => go(index - 1, -1)}
            aria-label="Previous bottle"
            className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill border border-control-edge bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-text"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1, 1)}
            aria-label="Next bottle"
            className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill border border-control-edge bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-text"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play rotation" : "Pause rotation"}
            aria-pressed={paused}
            className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill border border-border bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover"
          >
            {paused ? (
              <Play aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Pause aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Main 3-zone stage */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-5 px-5 py-4 lg:grid-cols-[206px_minmax(0,1fr)_240px]">
        {/* Bottle photo stage (drag to swipe + subtle 3D tilt) */}
        <div
          style={{ perspective: 900 }}
          onPointerMove={handleStageMove}
          onPointerLeave={handleStageLeave}
          className="mx-auto w-full max-w-[206px]"
        >
          <motion.div
            drag={reduced ? false : "x"}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.14}
            onDragEnd={(_, info) => {
              if (info.offset.x < -42) go(index + 1, 1);
              else if (info.offset.x > 42) go(index - 1, -1);
            }}
            style={reduced ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
            className="relative aspect-square w-full cursor-grab overflow-hidden rounded-field border border-border bg-photo-matte active:cursor-grabbing"
          >
            {previous?.image && (
              <img
                key={`prev-${previous.id}`}
                src={previous.image.local_path}
                alt=""
                width={640}
                height={640}
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
              />
            )}
            {prevIndex === null || reduced ? (
              <img
                key={`curr-static-${active.id}`}
                src={active.image?.local_path ?? ""}
                alt=""
                width={640}
                height={640}
                draggable={false}
                loading="eager"
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
              />
            ) : (
              <motion.img
                key={`curr-${active.id}`}
                src={active.image?.local_path ?? ""}
                alt=""
                width={640}
                height={640}
                draggable={false}
                loading="eager"
                initial={{ clipPath: incomingClip }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                transition={{ duration: 0.44, ease: EASE_OUT }}
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
              />
            )}
            {active.sizes_ml && (
              <div className="pointer-events-none absolute right-2 bottom-2 rounded-pill border border-border bg-surface px-2 py-0.5 text-xs text-text">
                <span className="font-mono font-semibold">{active.sizes_ml[0]}</span> ml
              </div>
            )}
          </motion.div>
        </div>

        {/* Bottle details */}
        <div className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active.id}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -5 }}
              transition={
                reduced
                  ? { duration: 0.1 }
                  : { duration: 0.22, delay: prevIndex === null ? 0 : 0.04, ease: EASE_OUT }
              }
              className="grid gap-2.5"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="inline-flex h-chip items-center rounded-pill bg-sunken px-2.5 font-medium text-text">
                  {active.category}
                </span>
                <span>{active.subline}</span>
                {active.calories_250ml !== null && (
                  <span className="text-text">
                    <span className="font-mono font-semibold">{active.calories_250ml}</span> kcal
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  className="drink-bar"
                  style={{ background: active.drink_color, height: "22px" }}
                />
                <h3 className="allo-display text-xl font-extrabold text-text">{active.name}</h3>
              </div>

              <p className="max-w-[54ch] text-sm text-muted">{active.benefit_summary}</p>

              <div className="flex flex-wrap gap-1.5">
                {active.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="inline-flex h-chip items-center rounded-pill border border-border bg-surface px-2.5 text-xs font-medium text-text"
                  >
                    {ing}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={() => onOpenDetail(active)}
                  className="pressable inline-flex h-control-sm cursor-pointer items-center gap-1 rounded-pill bg-primary px-3.5 text-xs font-semibold text-on-primary"
                >
                  <span>Full nutrition</span>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <span className="text-xs text-muted">
                  <strong className="font-semibold text-text">{active.top_benefit}</strong>{" "}
                  <span className="font-mono">
                    {active.benefit_scores[active.top_benefit]}/5
                  </span>
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Live morphing 8-axis Radar */}
        <div className="min-w-0 border-t border-border pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
          <MorphingRadar
            pillars={pillars}
            series={[{ menu: active, color: primaryColor }]}
            size={212}
            ariaLabel={`${active.name} benefit profile`}
          />
        </div>
      </div>

      {/* Real-bottle thumbnail filmstrip */}
      <div
        role="tablist"
        aria-label="Featured bottles"
        className="grid grid-cols-2 border-t border-border sm:grid-cols-4 lg:grid-cols-8"
      >
        {menus.map((m, i) => {
          const isCurrent = i === index;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => go(i, i > index ? 1 : -1)}
              className={cx(
                "pressable relative flex min-w-0 cursor-pointer items-center gap-2 border-r border-b border-border px-2.5 py-2 text-left text-xs last:border-r-0 lg:border-b-0",
                isCurrent
                  ? "bg-sunken font-semibold text-text"
                  : "bg-surface text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
              )}
            >
              {isCurrent && (
                <motion.span
                  layoutId="spotlight-active-rail"
                  transition={reduced ? { duration: 0 } : UI_SPRING}
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-border"
                >
                  <span
                    key={`prog-${index}`}
                    onAnimationEnd={() => {
                      if (running) go(index + 1, 1);
                    }}
                    className="block h-full w-full origin-left bg-primary"
                    style={
                      reduced
                        ? undefined
                        : {
                            animation: `spotlight-fill ${CYCLE_MS}ms linear forwards`,
                            animationPlayState: running ? "running" : "paused",
                          }
                    }
                  />
                </motion.span>
              )}
              {m.image && (
                <img
                  src={m.image.local_path}
                  alt=""
                  width={26}
                  height={26}
                  className="h-6 w-6 shrink-0 rounded-sm border border-border bg-photo-matte object-cover"
                />
              )}
              <span className="truncate">{m.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
