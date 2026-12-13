"use client";

import { useCallback, useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowDown, ArrowUpRight, Pause, Play } from "lucide-react";
import { KineticAlloTitle } from "@/components/KineticAlloTitle";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { EASE_OUT, PILLAR_COMPACT } from "@/lib/constants";
import { playTick } from "@/lib/sound";
import type { RejuveMenu } from "@/lib/types";
import { cx } from "@/lib/cx";

interface HeroWorld {
  menuId: string;
  chapter: string;
  worldName: string;
  backdrop: string;
  sublineMood: string;
  accent: string;
}

const HERO_WORLDS: HeroWorld[] = [
  {
    menuId: "asian-green",
    chapter: "01",
    worldName: "Emerald Greens",
    backdrop: "/images/editorial/hero-emerald.jpg",
    sublineMood: "Chlorophyll, raw cold-pressed",
    accent: "#4ADE80",
  },
  {
    menuId: "firey-beat",
    chapter: "02",
    worldName: "Ruby Beetroot",
    backdrop: "/images/editorial/hero-ruby.jpg",
    sublineMood: "Beetroot & warming ginger",
    accent: "#FB7185",
  },
  {
    menuId: "turmeric-ginger-shot",
    chapter: "03",
    worldName: "Golden Jamu",
    backdrop: "/images/editorial/hero-golden.jpg",
    sublineMood: "Indonesian turmeric heritage",
    accent: "#FBBF24",
  },
  {
    menuId: "chocolate-high-almond",
    chapter: "04",
    worldName: "Velvet Cacao",
    backdrop: "/images/editorial/hero-cacao.jpg",
    sublineMood: "Roasted almond & raw cacao",
    accent: "#D6A885",
  },
];

const CYCLE_MS = 7500;

interface EditorialHeroProps {
  menus: RejuveMenu[];
  onJumpToCatalog: () => void;
}

/* Pure Cinema Full-Viewport (100svh) Editorial Hero:
 * - Zero ornaments, zero marquee tickers, zero watermark words, zero box outlines
 * - Full-bleed Hasselblad macro liquid photography with directional clip-path wipes & pointer parallax
 * - Monumental KineticAlloTitle + direct functional world selector */
export function EditorialHero({ menus, onJumpToCatalog }: EditorialHeroProps) {
  const reduced = usePrefersReducedMotion();
  const [idx, setIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 140, damping: 24, mass: 0.8 });
  const sy = useSpring(my, { stiffness: 140, damping: 24, mass: 0.8 });

  const bgX = useTransform(sx, [-0.5, 0.5], [24, -24]);
  const bgY = useTransform(sy, [-0.5, 0.5], [14, -14]);

  const byId = useMemo(() => new Map(menus.map((m) => [m.id, m])), [menus]);
  const total = HERO_WORLDS.length;
  const running = !paused && !hovered && !tabHidden && !reduced;

  const go = useCallback(
    (nextRaw: number, sound = true) => {
      const next = ((nextRaw % total) + total) % total;
      setIdx((cur) => {
        if (cur === next) return cur;
        setPrevIdx(cur);
        if (sound) playTick(next);
        return next;
      });
    },
    [total]
  );

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const world = HERO_WORLDS[idx];
  const prevWorld = prevIdx !== null ? HERO_WORLDS[prevIdx] : null;
  const activeMenu = byId.get(world.menuId) ?? menus[0];
  if (!activeMenu) return null;

  const handleMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5);
    my.set((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5);
  };

  return (
    <section
      aria-label="the side : rejuve menu lab hero showcase"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHovered(true);
      }}
      onPointerMove={handleMove}
      onPointerLeave={() => {
        setHovered(false);
        mx.set(0);
        my.set(0);
      }}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#090A09] text-[#F5F3EE]"
    >
      {/* Full-viewport bespoke Hasselblad macro liquid photography */}
      <motion.div
        aria-hidden="true"
        style={reduced ? undefined : { x: bgX, y: bgY, scale: 1.07 }}
        className="pointer-events-none absolute inset-0"
      >
        {prevWorld && (
          <img
            key={`prev-art-${prevWorld.chapter}`}
            src={prevWorld.backdrop}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}
        {prevIdx === null || reduced ? (
          <img
            key={`static-art-${world.chapter}`}
            src={world.backdrop}
            alt=""
            loading="eager"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <motion.img
            key={`live-art-${world.chapter}`}
            src={world.backdrop}
            alt=""
            loading="eager"
            initial={{ clipPath: "inset(0% 0% 0% 100%)", scale: 1.08 }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
            transition={{ duration: 0.85, ease: EASE_OUT }}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}

        {/* Phones: type sits over the splash itself, so the whole lower frame darkens */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,10,9,0.1)_0%,rgba(9,10,9,0.62)_42%,rgba(9,10,9,0.8)_100%)] sm:hidden" />

        {/* Cinematic soft directional scrim — keeps right-side liquid splash radiant while anchoring left type */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(100deg, rgba(9,10,9,0.88) 0%, rgba(9,10,9,0.5) 44%, rgba(9,10,9,0.06) 76%, rgba(9,10,9,0.25) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(9,10,9,0.28) 0%, rgba(9,10,9,0) 20%, rgba(9,10,9,0) 70%, rgba(9,10,9,0.92) 100%)",
          }}
        />
      </motion.div>

      {/* Center Monumental Typography Stage — Zero Boxes, Zero Outlines, Zero Ornaments */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-end px-5 pb-6 sm:px-10 sm:pb-12 rail:pt-14 rail:pl-24 bar:pt-[calc(76px_+_var(--safe-t))] [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:pb-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeMenu.id}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16 }}
            transition={{ duration: 0.42, ease: EASE_OUT }}
            className="grid max-w-[820px] grid-cols-[minmax(0,1fr)] gap-4 sm:gap-6 [@media(max-height:500px)]:gap-2"
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#F5F3EE]/75 sm:gap-x-5">
              <span>{activeMenu.category}</span>
              {activeMenu.sizes_ml && <span>{activeMenu.sizes_ml[0]} ml</span>}
              <span>
                {PILLAR_COMPACT[activeMenu.top_benefit]}{" "}
                {activeMenu.benefit_scores[activeMenu.top_benefit]}/5
              </span>
            </div>

            <div className="grid gap-1">
              <KineticAlloTitle
                text={activeMenu.name}
                as="h1"
                className="text-[clamp(44px,9.6vw,144px)] leading-[0.88] font-black tracking-[-0.05em] text-[#F5F3EE] [@media(max-height:500px)]:text-[clamp(32px,6vw,52px)]"
              />
              <span className="text-[clamp(20px,3.2vw,46px)] leading-tight font-normal italic text-[#F5F3EE]/72 [@media(max-height:500px)]:text-base">
                {world.sublineMood}
              </span>
            </div>

            <p className="max-w-[46ch] text-sm leading-relaxed text-[#F5F3EE]/80 max-sm:line-clamp-2 sm:text-lg [@media(max-height:500px)]:line-clamp-2 [@media(max-height:500px)]:text-xs">
              {activeMenu.benefit_summary}
            </p>

            {/* Plain typographic ingredient readout (desktop/tablet only for cleaner mobile hero) */}
            <div className="hidden flex-wrap items-center gap-x-5 gap-y-1 text-sm font-medium text-[#F5F3EE]/75 sm:flex [@media(max-height:500px)]:hidden">
              {activeMenu.ingredients.map((ing) => (
                <span key={ing}>{ing}</span>
              ))}
            </div>

            {/* Direct primary & catalog CTAs */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 sm:gap-x-5 sm:pt-2">
              <Link
                href={`/drink/${activeMenu.id}`}
                className="pressable inline-flex h-12 max-w-full items-center gap-2 rounded-pill bg-[#F5F3EE] px-6 text-sm font-bold text-[#090A09] sm:h-13 sm:px-7 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white [@media(max-height:500px)]:h-10"
              >
                <span className="truncate">Explore {activeMenu.name}</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={2} />
              </Link>

              <button
                type="button"
                onClick={onJumpToCatalog}
                className="pressable inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-pill px-2 text-sm font-semibold text-[#F5F3EE]/80 sm:h-13 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE] [@media(max-height:500px)]:h-10"
              >
                <span>Browse all 76</span>
                <ArrowDown aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Functional 4-World Selector */}
      <div className="relative z-10 bg-gradient-to-t from-[#090A09] via-[#090A09]/85 to-transparent">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-5 pt-3 pb-[calc(18px_+_var(--safe-b))] sm:px-10 sm:py-6 rail:pl-24 [@media(max-height:500px)]:py-2.5">
          <div
            role="tablist"
            aria-label="Featured menu chapters"
            className="grid min-w-0 flex-1 grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4"
          >
            {HERO_WORLDS.map((w, i) => {
              const isActive = i === idx;
              return (
                <button
                  key={w.chapter}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => go(i)}
                  className={cx(
                    "pressable relative flex min-w-0 cursor-pointer flex-col justify-center pt-2.5 pb-1 text-left transition-opacity duration-200 pointer-coarse:min-h-11",
                    isActive
                      ? "text-[#F5F3EE] opacity-100"
                      : "text-[#F5F3EE]/62 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]/88"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2px] overflow-hidden rounded-pill bg-white/18"
                  >
                    {isActive && (
                      <span
                        key={`hero-bar-${idx}`}
                        onAnimationEnd={() => {
                          if (running) go(idx + 1, false);
                        }}
                        className="block h-full w-full origin-left"
                        style={{
                          background: w.accent,
                          animation: reduced ? "none" : `spotlight-fill ${CYCLE_MS}ms linear forwards`,
                          animationPlayState: running ? "running" : "paused",
                        }}
                      />
                    )}
                  </span>
                  <div className="truncate text-xs font-bold sm:text-sm">{w.worldName}</div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play showcase" : "Pause showcase"}
            aria-pressed={paused}
            className="pressable inline-flex h-control w-control shrink-0 cursor-pointer items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
          >
            {paused ? (
              <Play aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Pause aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
