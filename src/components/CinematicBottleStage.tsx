"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { OutlineWord } from "@/components/brand/OutlineWord";
import { WebGLCausticField } from "@/components/WebGLCausticField";
import { KineticAlloTitle } from "@/components/KineticAlloTitle";
import { MorphingRadar } from "@/components/charts/MorphingRadar";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  EASE_OUT,
  PILLAR_COLOR,
  SPOTLIGHT_KEYWORDS,
  UI_SPRING,
} from "@/lib/constants";
import { playTick } from "@/lib/sound";
import type { BenefitPillar, RejuveMenu } from "@/lib/types";
import { cx } from "@/lib/cx";

interface CinematicBottleStageProps {
  menus: RejuveMenu[];
  pillars: BenefitPillar[];
  onOpenDetail: (menu: RejuveMenu) => void;
}

const CYCLE_MS = 7000;

/* Full-Bleed Edge-to-Edge Next.js Keynote Studio Stage:
 * - True GPU WebGL GLSL caustic shader tinted to each cold-pressed drink + radial shockwave on switch
 * - 7-bottle 3D perspective Cover-Flow arc (gyroscopic ±9deg tilt, horizontal drag/fling, clickable sides)
 * - Giant parallax Allo OutlineWord backdrop + live per-letter KineticAlloTitle headline
 * - Direct Next.js <Link href="/drink/[id]"> route + 12-bottle Leica magnetic scrub dial with sound ticks */
export function CinematicBottleStage({
  menus,
  pillars,
  onOpenDetail,
}: CinematicBottleStageProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [dialHover, setDialHover] = useState<number | null>(null);
  const reduced = usePrefersReducedMotion();

  const pointerXRef = useRef(0.5);
  const pointerYRef = useRef(0.5);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 220, damping: 28, mass: 0.65 });
  const sy = useSpring(my, { stiffness: 220, damping: 28, mass: 0.65 });

  const heroRotateY = useTransform(sx, [-0.5, 0.5], [-9, 9]);
  const heroRotateX = useTransform(sy, [-0.5, 0.5], [8, -8]);
  const wordX = useTransform(sx, [-0.5, 0.5], [26, -26]);
  const wordY = useTransform(sy, [-0.5, 0.5], [12, -12]);

  const handleStageMove = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    pointerXRef.current = nx;
    pointerYRef.current = ny;
    if (!reduced && e.pointerType === "mouse") {
      mx.set(nx - 0.5);
      my.set(ny - 0.5);
    }
  };

  const handleStageLeave = () => {
    setHovered(false);
    pointerXRef.current = 0.5;
    pointerYRef.current = 0.5;
    mx.set(0);
    my.set(0);
  };

  const total = menus.length;
  const running = !paused && !hovered && !focused && !tabHidden && !reduced && total > 1;

  const go = useCallback(
    (nextRaw: number, withSound = true) => {
      if (total === 0) return;
      const next = ((nextRaw % total) + total) % total;
      setIndex((cur) => {
        if (cur !== next && withSound) playTick(next % 5);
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

  if (total === 0) return null;

  const active = menus[index];
  const primaryColor = PILLAR_COLOR[active.top_benefit] ?? "var(--chart-1)";
  const keyword = SPOTLIGHT_KEYWORDS[active.id] ?? active.name.split(" ")[0];

  // 7-slot 3D Cover-Flow arc (-3..+3)
  const offsets = [-3, -2, -1, 0, 1, 2, 3] as const;
  const fanSlots = offsets.map((offset) => {
    const idx = ((index + offset) % total + total) % total;
    return { offset, idx, menu: menus[idx] };
  });

  return (
    <section
      aria-label="Featured Re.juve cold-pressed bottle stage"
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handleStageMove}
      onPointerLeave={handleStageLeave}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      className="relative w-full min-w-0 overflow-hidden border-b border-border bg-surface"
    >
      {/* Full-bleed GPU WebGL GLSL Caustic Liquid Shader */}
      <WebGLCausticField
        colorHex={active.drink_color}
        pulseKey={active.id}
        pointerX={pointerXRef}
        pointerY={pointerYRef}
      />

      {/* Centered max-w-1200 inner composition */}
      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Compact top strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 pb-2">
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
              stage
            </h2>
            <span className="font-mono text-xs text-muted">
              {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous bottle"
              className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill border border-control-edge bg-surface text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-text"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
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

        {/* Main 3-Zone Keynote Stage: 7-Bottle 3D Arc | Kinetic Readout | Morphing Radar */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-5 py-4 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)_220px]">
          {/* Zone 1: 7-Bottle 3D Cover-Flow Arc + Giant Parallax Allo OutlineWord */}
          <div
            style={{ perspective: 1150 }}
            className="relative flex h-[272px] w-full items-center justify-center overflow-hidden"
          >
            <motion.div
              aria-hidden="true"
              style={reduced ? undefined : { x: wordX, y: wordY }}
              className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={keyword}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 0.24, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.05 }}
                  transition={{ duration: reduced ? 0.1 : 0.34, ease: EASE_OUT }}
                  className="text-text"
                >
                  <OutlineWord
                    weight={0.017}
                    className="allo-outline-word whitespace-nowrap"
                    style={{ fontSize: "120px", lineHeight: "120px" }}
                  >
                    {keyword}
                  </OutlineWord>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <motion.div
              drag={reduced ? false : "x"}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x < -36 || info.velocity.x < -280) go(index + 1);
                else if (info.offset.x > 36 || info.velocity.x > 280) go(index - 1);
              }}
              className="relative flex h-full w-full cursor-grab items-center justify-center active:cursor-grabbing"
            >
              {fanSlots.map(({ offset, idx, menu }) => {
                const isCenter = offset === 0;
                const abs = Math.abs(offset);
                const xShift = offset * 86;
                const scale = isCenter ? 1 : abs === 1 ? 0.78 : abs === 2 ? 0.61 : 0.48;
                const rotY = offset * -17;
                const opacity = isCenter ? 1 : abs === 1 ? 0.88 : abs === 2 ? 0.5 : 0.22;
                const zIndex = 40 - abs * 10;

                return (
                  <motion.button
                    key={menu.id}
                    type="button"
                    onClick={() => (isCenter ? onOpenDetail(menu) : go(idx))}
                    aria-label={isCenter ? `Quick view ${menu.name}` : `Focus ${menu.name}`}
                    initial={false}
                    animate={{
                      x: xShift,
                      scale,
                      rotateY: rotY,
                      opacity,
                    }}
                    transition={
                      reduced
                        ? { duration: 0.1 }
                        : { type: "spring", stiffness: 320, damping: 32, mass: 0.8 }
                    }
                    style={{
                      zIndex,
                      transformStyle: "preserve-3d",
                    }}
                    className={cx(
                      "absolute aspect-square w-[216px] cursor-pointer overflow-hidden rounded-field border bg-photo-matte",
                      isCenter
                        ? "border-border-hover shadow-floating"
                        : "border-border shadow-card"
                    )}
                  >
                    <motion.div
                      style={
                        isCenter && !reduced
                          ? {
                              rotateX: heroRotateX,
                              rotateY: heroRotateY,
                              transformStyle: "preserve-3d",
                            }
                          : undefined
                      }
                      className="relative h-full w-full"
                    >
                      {menu.image && (
                        <img
                          src={menu.image.local_path}
                          alt=""
                          width={640}
                          height={640}
                          draggable={false}
                          loading={abs <= 1 ? "eager" : "lazy"}
                          className="pointer-events-none h-full w-full select-none object-cover"
                        />
                      )}
                      {isCenter && menu.sizes_ml && (
                        <span className="pointer-events-none absolute right-2 bottom-2 rounded-pill border border-border bg-surface px-2 py-0.5 text-xs text-text">
                          <span className="font-mono font-semibold">{menu.sizes_ml[0]}</span> ml
                        </span>
                      )}
                    </motion.div>
                  </motion.button>
                );
              })}
            </motion.div>
          </div>

          {/* Zone 2: Per-letter Kinetic Allo Title + Real Next.js Route Link */}
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active.id}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reduced ? 0.1 : 0.22, ease: EASE_OUT }}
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
                    style={{ background: active.drink_color, height: "26px" }}
                  />
                  <KineticAlloTitle
                    text={active.name}
                    as="h3"
                    className="text-xl font-extrabold text-text sm:text-[28px] sm:leading-[32px]"
                  />
                </div>

                <p className="max-w-[46ch] text-sm text-muted">{active.benefit_summary}</p>

                <div className="flex flex-wrap gap-1.5">
                  {active.ingredients.map((ing, i) => (
                    <motion.span
                      key={ing}
                      initial={reduced ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { duration: 0.18, delay: i * 0.025, ease: EASE_OUT }
                      }
                      className="inline-flex h-chip items-center rounded-pill border border-border bg-surface px-2.5 text-xs font-medium text-text"
                    >
                      {ing}
                    </motion.span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/drink/${active.id}`}
                    className="pressable inline-flex h-control-sm items-center gap-1 rounded-pill bg-primary px-4 text-xs font-semibold text-on-primary"
                  >
                    <span>Explore drink</span>
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(active)}
                    className="pressable inline-flex h-control-sm cursor-pointer items-center rounded-pill border border-border bg-surface px-3.5 text-xs font-semibold text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken"
                  >
                    Quick view
                  </button>
                  <span className="ml-1 text-xs text-muted">
                    <strong className="font-semibold text-text">{active.top_benefit}</strong>{" "}
                    <span className="font-mono">
                      {active.benefit_scores[active.top_benefit]}/5
                    </span>
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Zone 3: Live Morphing 8-Axis Radar */}
          <div className="min-w-0 border-t border-border pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
            <MorphingRadar
              pillars={pillars}
              series={[{ menu: active, color: primaryColor }]}
              size={208}
              ariaLabel={`${active.name} benefit radar`}
            />
          </div>
        </div>
      </div>

      {/* Full-Width Leica Magnetic Focus Scrub Dial */}
      <div className="relative z-10 border-t border-border bg-surface">
        <div
          role="tablist"
          aria-label="Bottle dial"
          onPointerLeave={() => setDialHover(null)}
          className="mx-auto flex max-w-[1200px] items-stretch overflow-x-auto"
        >
          {menus.map((m, i) => {
            const isCurrent = i === index;
            const dist = dialHover !== null ? Math.abs(dialHover - i) : 99;
            const tickScale = isCurrent ? 1 : dist === 0 ? 0.92 : dist === 1 ? 0.68 : 0.42;

            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onPointerEnter={() => setDialHover(i)}
                onClick={() => go(i)}
                className={cx(
                  "pressable relative flex min-w-[92px] flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 border-r border-border px-2 py-2.5 text-center text-xs last:border-r-0",
                  isCurrent
                    ? "bg-sunken font-semibold text-text"
                    : "bg-surface text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                )}
              >
                {isCurrent && (
                  <motion.span
                    layoutId="stage-dial-rail"
                    transition={reduced ? { duration: 0 } : UI_SPRING}
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-border"
                  >
                    <span
                      key={`dial-prog-${index}`}
                      onAnimationEnd={() => {
                        if (running) go(index + 1, false);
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

                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="block w-[2px] rounded-[1px] transition-transform duration-150"
                    style={{
                      height: "18px",
                      background: isCurrent ? m.drink_color : "var(--border-hover)",
                      transform: `scaleY(${tickScale})`,
                    }}
                  />
                  {m.image && (
                    <img
                      src={m.image.local_path}
                      alt=""
                      width={24}
                      height={24}
                      className="h-6 w-6 shrink-0 rounded-sm border border-border bg-photo-matte object-cover"
                    />
                  )}
                </div>
                <span className="max-w-full truncate">{m.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
