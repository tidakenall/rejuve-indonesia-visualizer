"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import { EASE_OUT, PILLAR_COMPACT, UI_SPRING } from "@/lib/constants";
import { playSwitch, playTick } from "@/lib/sound";
import { cx } from "@/lib/cx";
import type { RejuveMenu } from "@/lib/types";

interface TwelveIconsStageProps {
  menus: RejuveMenu[];
  onOpenDetail: (menu: RejuveMenu) => void;
  onSkipToCatalog: () => void;
}

type ExhibitionMode = "exhibition" | "wheel";

/* Refined museum-paper botanical mineral wall tints (subtle low-saturation stone tones so
 * studio bottles dissolve seamlessly via mix-blend-multiply with zero square edges). */
const MINERAL_WALL: Record<string, string> = {
  "asian-green": "#EAEFE4",
  "firey-beat": "#F4E7EA",
  "u-glw": "#F6EFE1",
  "tropic-chia": "#F5F0DF",
  "crush-watermelon": "#F6E9E7",
  "turmeric-ginger-shot": "#F5ECD8",
  "beat-that": "#F3E6E9",
  "tropic-orange": "#F6EDE0",
  "green-glory": "#E8EEE4",
  copacabana: "#F4EFE2",
  "chocolate-high-almond": "#EDE6DE",
  "almond-milk": "#F1EDE6",
};

/* Awwwards SOTD Full-Viewport Zero-Box Exhibition for "Twelve Raw Icons":
 * Synthesizes AUGE Experience (zero boxed cards, full-bleed edge-to-edge bleeding typography),
 * ViV MGMT (cropped giant wordmark interleaved behind floating photography in negative space),
 * SANTAL (full-bleed surface polarity shifts + 1px architectural floor hairline),
 * Agrumea Farm (floating botanical glass vessels over mineral stone), and
 * Creative Reference Library (60fps wave-magnified bottle lineup + full-bleed 3D Wheel mode). */
export function TwelveIconsStage({
  menus,
  onOpenDetail,
  onSkipToCatalog,
}: TwelveIconsStageProps) {
  const reduced = usePrefersReducedMotion();
  const phone = useMediaQuery(PHONE_QUERY);
  const [mode, setMode] = useState<ExhibitionMode>("exhibition");
  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverLineIdx, setHoverLineIdx] = useState<number | null>(null);

  // Smooth 3D tilt + parallax for the monumental free-floating center bottle
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 140, damping: 24, mass: 0.7 });
  const smy = useSpring(my, { stiffness: 140, damping: 24, mass: 0.7 });

  const bottleRotate = useTransform(smx, [-0.5, 0.5], [-4.5, 4.5]);
  const bottleX = useTransform(smx, [-0.5, 0.5], [-16, 16]);
  const bottleY = useTransform(smy, [-0.5, 0.5], [-10, 10]);
  const wordX = useTransform(smx, [-0.5, 0.5], [38, -38]);

  const dragStartX = useRef<number | null>(null);
  const dockRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasInteractedRef = useRef(false);

  const total = menus.length;
  const safeIdx = total > 0 ? ((activeIdx % total) + total) % total : 0;

  useEffect(() => {
    if (!phone || !hasInteractedRef.current || total === 0) return;
    dockRefs.current[safeIdx]?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [safeIdx, phone, reduced, total]);

  if (total === 0) return null;

  const active = menus[safeIdx];
  const wallBg = MINERAL_WALL[active.id] ?? "#F5F3EE";

  const selectIndex = (idx: number, sound = true) => {
    hasInteractedRef.current = true;
    const next = ((idx % total) + total) % total;
    if (next === safeIdx) return;
    if (sound) playTick(next % 6);
    setActiveIdx(next);
  };

  const handleStageMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5);
    my.set((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5);
  };

  const handleLineupMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = (e.clientX - rect.left) / Math.max(1, rect.width);
    const floatIdx = Math.max(0, Math.min(total - 1, frac * total - 0.5));
    setHoverLineIdx(floatIdx);
    const nearest = Math.round(floatIdx);
    if (nearest >= 0 && nearest < total && nearest !== safeIdx) {
      selectIndex(nearest, true);
    }
  };

  const handleWheelDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
  };

  const handleWheelUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > 36) {
      selectIndex(safeIdx + (delta < 0 ? 1 : -1));
    }
  };

  return (
    <section
      aria-label="Twelve raw icons botanical exhibition"
      onPointerMove={handleStageMove}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
        setHoverLineIdx(null);
      }}
      style={{
        backgroundColor: wallBg,
        transition: "background-color 600ms cubic-bezier(0.23, 1, 0.32, 1)",
      }}
      className="relative flex min-h-[82svh] w-full flex-col justify-between overflow-hidden text-[#111211] sm:min-h-[100svh]"
    >
      {/* TOP BAR: Edge-Pinned Minimal Swiss Controls (ViV + SANTAL inspired — zero boxes) */}
      <div className="relative z-20 flex w-full items-center justify-between gap-2.5 px-5 pt-8 sm:flex-wrap sm:gap-4 sm:px-10 rail:px-18 bar:pt-[calc(76px_+_var(--safe-t))]">
        <div className="flex min-w-0 items-baseline gap-2.5 sm:gap-4">
          <h2 className="allo-display truncate text-base font-black tracking-tight text-[#111211] sm:text-xl">
            Twelve raw{" "}
            <span className="font-normal italic text-[#111211]/55">icons</span>
          </h2>
          <span className="shrink-0 text-xs font-bold text-[#111211]/60">
            {String(safeIdx + 1).padStart(2, "0")}/{total}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-4 sm:gap-5">
          {/* Pure typographic mode switcher */}
          <div
            role="radiogroup"
            aria-label="Exhibition view mode"
            className="inline-flex items-center gap-1 rounded-pill bg-[#111211]/[0.07] p-1"
          >
            {(
              [
                ["exhibition", "Lineup"],
                ["wheel", "3D Wheel"],
              ] as const
            ).map(([m, label]) => {
              const isActive = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => {
                    playSwitch();
                    setMode(m);
                  }}
                  className={cx(
                    "pressable relative h-8 cursor-pointer rounded-pill px-3 text-xs font-bold whitespace-nowrap transition-colors sm:h-control-sm sm:px-4",
                    isActive
                      ? "text-[#F5F3EE]"
                      : "text-[#111211]/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#111211]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="twelve-icons-exhibition-pill"
                      transition={reduced ? { duration: 0 } : UI_SPRING}
                      className="absolute inset-0 rounded-pill bg-[#111211]"
                    />
                  )}
                  <span className="relative">
                    {m === "wheel" ? (
                      <>
                        <span className="hidden sm:inline">3D </span>Wheel
                      </>
                    ) : (
                      label
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onSkipToCatalog}
            className="pressable hidden h-control cursor-pointer items-center gap-1.5 text-xs font-bold text-[#111211]/65 sm:inline-flex [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#111211]"
          >
            <span>All 76</span>
            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* =================================================================
       * MODE A: FULL-VIEWPORT LIVING EXHIBITION + 60FPS MAGNETIC LINEUP
       * ================================================================= */}
      {mode === "exhibition" ? (
        <>
          {/* CENTER MONUMENTAL STAGE: Zero Boxes, Pure Negative Space + Bleed Type + Giant 3D Bottle */}
          <div
            onPointerDown={handleWheelDown}
            onPointerUp={handleWheelUp}
            onPointerCancel={() => {
              dragStartX.current = null;
            }}
            className="relative flex flex-1 touch-pan-y flex-col items-center justify-center px-5 py-3 sm:px-10 sm:py-6 rail:px-18"
          >
            {/* Colossal edge-to-edge bleeding Allo wordmark behind the floating bottle */}
            <motion.div
              aria-hidden="true"
              style={reduced ? undefined : { x: wordX }}
              className="pointer-events-none absolute inset-x-0 top-[150px] -translate-y-1/2 overflow-hidden text-center select-none sm:top-[230px] lg:top-1/2 lg:overflow-visible"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`bg-word-${active.id}`}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: -24, scale: 1.02 }}
                  transition={{ duration: 0.36, ease: EASE_OUT }}
                  className="allo-display whitespace-nowrap max-lg:[text-wrap:nowrap]! text-[clamp(96px,17.5vw,270px)] leading-[0.84] font-black tracking-[-0.06em] text-[#111211]/[0.07]"
                >
                  {active.name}
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {/* Asymmetric 3-Column Editorial Composition: Left Specs | Giant Free-Floating Bottle | Right Manifesto & CTA */}
            <div className="relative grid w-full max-w-[1380px] grid-cols-[minmax(0,1fr)] items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)]">
              {/* LEFT: Pure Typographic Botanical Coordinates (no boxes, hairline baseline only) */}
              <div className="order-2 grid content-center gap-5 lg:order-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`left-spec-${active.id}`}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="grid gap-4"
                  >
                    <div className="text-xs font-bold text-[#111211]/50">{active.category}</div>
                    <h3 className="allo-display text-[clamp(36px,4.4vw,64px)] leading-[0.9] font-black tracking-[-0.045em] text-[#111211]">
                      {active.name}
                    </h3>
                    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-t border-[#111211]/12 pt-4 text-xs">
                      <div>
                        <div className="text-[#111211]/45">Lead benefit</div>
                        <div className="mt-0.5 text-sm font-extrabold text-[#111211]">
                          {PILLAR_COMPACT[active.top_benefit]}{" "}
                          {active.benefit_scores[active.top_benefit]}/5
                        </div>
                      </div>
                      {active.calories_250ml !== null && (
                        <div>
                          <div className="text-[#111211]/45">Energy</div>
                          <div className="mt-0.5 text-sm font-extrabold text-[#111211]">
                            {active.calories_250ml} kcal
                          </div>
                        </div>
                      )}
                      {active.sizes_ml && (
                        <div>
                          <div className="text-[#111211]/45">Volume</div>
                          <div className="mt-0.5 text-sm font-extrabold text-[#111211]">
                            {active.sizes_ml[0]} ml
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* CENTER: ENORMOUS FREE-FLOATING STUDIO BOTTLE — ZERO BOX, ZERO PERSPECTIVE ISOLATION */}
              <div className="order-1 flex items-center justify-center lg:order-2">
                <motion.button
                  type="button"
                  onClick={() => onOpenDetail(active)}
                  aria-label={`Inspect ${active.name}`}
                  style={
                    reduced
                      ? undefined
                      : {
                          x: bottleX,
                          y: bottleY,
                          rotate: bottleRotate,
                        }
                  }
                  className="relative flex h-[240px] w-full max-w-[440px] cursor-pointer items-center justify-center bg-transparent sm:h-[420px] lg:h-[490px]"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {active.image && (
                      <motion.img
                        key={`hero-bottle-${active.id}`}
                        src={active.image.local_path}
                        alt={active.name}
                        width={800}
                        height={800}
                        loading="eager"
                        draggable={false}
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.95 }}
                        transition={{ duration: 0.34, ease: EASE_OUT }}
                        className="h-full w-full object-contain"
                      />
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>

              {/* RIGHT: AUGE-Style Editorial Manifesto + Ingredients + Direct Actions */}
              <div className="order-3 grid content-center gap-4 lg:justify-items-end lg:text-right">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`right-spec-${active.id}`}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="grid gap-3.5 lg:justify-items-end"
                  >
                    <p className="hidden max-w-[34ch] text-base leading-relaxed font-medium text-[#111211]/78 sm:block">
                      {active.benefit_summary}
                    </p>

                    <div className="hidden flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#111211]/55 sm:flex lg:justify-end">
                      {active.ingredients.map((ing) => (
                        <span key={ing}>{ing}</span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2.5 pt-0.5 max-sm:w-full max-sm:*:flex-1 max-sm:*:justify-center sm:gap-3 sm:pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(active)}
                        className="pressable inline-flex h-11 cursor-pointer items-center rounded-pill bg-[#111211]/[0.08] px-5 text-xs font-bold text-[#111211] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#111211]/15"
                      >
                        Quick peek
                      </button>
                      <Link
                        href={`/drink/${active.id}`}
                        className="pressable inline-flex h-11 items-center gap-2 rounded-pill bg-[#111211] px-5 text-xs font-bold text-[#F5F3EE] sm:px-6 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-90"
                      >
                        <span>Full page</span>
                        <ArrowUpRight aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                      </Link>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* BOTTOM FULL-WIDTH MAGNETIC 12-BOTTLE ARCHITECTURAL GALLERY LINEUP (TRUE TRANSPARENCY!) */}
          <div className="relative w-full px-5 pt-2 pb-6 sm:px-10 sm:pt-0 sm:pb-8 rail:px-18">
            <div
              onPointerMove={handleLineupMove}
              onPointerLeave={() => setHoverLineIdx(null)}
              className="mx-auto max-w-[1380px] border-b border-[#111211]/15 pb-3 max-sm:-mx-5 max-sm:scroll-strip max-sm:items-end max-sm:gap-2 max-sm:px-5 max-sm:pt-4 max-sm:pr-10 max-sm:scroll-fade-x sm:grid sm:grid-cols-12 sm:items-end sm:gap-2"
            >
              {menus.map((menu, i) => {
                const isSelected = i === safeIdx;
                const focusPos = hoverLineIdx !== null ? hoverLineIdx : safeIdx;
                const dist = Math.abs(i - focusPos);
                const wave = reduced ? 0 : Math.exp(-(dist * dist) / 2.2);
                const scale = phone ? (isSelected ? 1.14 : 0.94) : 1 + wave * 0.42;
                const liftY = phone ? (isSelected ? -5 : 0) : -(wave * 18);

                return (
                  <motion.button
                    key={menu.id}
                    ref={(el) => {
                      dockRefs.current[i] = el;
                    }}
                    type="button"
                    onClick={() => {
                      if (isSelected) onOpenDetail(menu);
                      else selectIndex(i);
                    }}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(":focus-visible")) selectIndex(i, false);
                    }}
                    aria-label={`${menu.name} (${i + 1} of ${total})`}
                    aria-pressed={isSelected}
                    animate={{
                      scale: reduced ? (isSelected ? 1.1 : 1) : scale,
                      y: reduced ? (isSelected ? -4 : 0) : liftY,
                      opacity: isSelected ? 1 : phone ? 0.5 : 0.48 + wave * 0.48,
                    }}
                    transition={
                      reduced
                        ? { duration: 0.1 }
                        : { type: "spring", stiffness: 360, damping: 28, mass: 0.6 }
                    }
                    className="group relative flex origin-bottom shrink-0 cursor-pointer flex-col items-center focus-visible:outline-none max-sm:w-[50px]"
                  >
                    {menu.image && (
                      <img
                        src={menu.image.local_path}
                        alt=""
                        width={240}
                        height={240}
                        loading="eager"
                        draggable={false}
                        className="h-[62px] w-full object-contain sm:h-[112px]"
                      />
                    )}
                    {phone && (
                      <span
                        aria-hidden="true"
                        className={cx(
                          "mt-1.5 h-[2.5px] w-4 rounded-pill transition-opacity duration-200",
                          isSelected ? "bg-[#111211] opacity-100" : "opacity-0"
                        )}
                      />
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Razor-clean 1px hairline floor readout beneath the 12 standing bottles (hidden on mobile for clean calm) */}
            <div className="mx-auto mt-3 hidden max-w-[1380px] items-center justify-between gap-4 text-xs sm:flex">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => selectIndex(safeIdx - 1)}
                  aria-label="Previous icon"
                  className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill bg-[#111211]/[0.08] text-[#111211] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#111211] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]"
                >
                  <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => selectIndex(safeIdx + 1)}
                  aria-label="Next icon"
                  className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill bg-[#111211]/[0.08] text-[#111211] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#111211] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]"
                >
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
                <span className="hidden font-semibold text-[#111211]/50 sm:inline">
                  Glide across all 12 bottles to inspect
                </span>
              </div>

              <div className="font-extrabold text-[#111211]">
                {active.name}
              </div>
            </div>
          </div>
        </>
      ) : (
        /* =================================================================
         * MODE B: FULL-BLEED RADIAL BOTANICAL WHEEL (ZERO BOXED FRAME, ZERO ISOLATION)
         * ================================================================= */
        <div
          onPointerDown={handleWheelDown}
          onPointerUp={handleWheelUp}
          onPointerCancel={() => {
            dragStartX.current = null;
          }}
          className="relative flex flex-1 cursor-grab touch-pan-y flex-col justify-between overflow-hidden px-5 py-4 select-none active:cursor-grabbing sm:px-10 sm:py-8 rail:px-18"
        >
          {/* Full-bleed cropped bleeding typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[44%] -translate-y-1/2 whitespace-nowrap text-center text-[clamp(88px,18vw,270px)] leading-[0.84] font-black tracking-[-0.06em] text-[#111211]/[0.065] sm:top-1/2 sm:whitespace-normal"
          >
            {active.name}
          </div>

          {/* Curved Orbital Bottle Wheel Floating Directly on Full-Bleed Mineral Canvas */}
          <div className="relative my-auto flex h-[340px] w-full items-center justify-center sm:h-[510px]">
            {menus.map((menu, i) => {
              let offset = i - safeIdx;
              if (offset > total / 2) offset -= total;
              if (offset < -total / 2) offset += total;
              const abs = Math.abs(offset);
              if (abs > 3) return null;

              const xPos = offset * (phone ? 148 : 245);
              const yPos = abs * abs * (phone ? 18 : 24);
              const scale = abs === 0 ? (phone ? 1.18 : 1.24) : abs === 1 ? 0.8 : abs === 2 ? 0.56 : 0.4;
              const rotate = offset * 4.5;
              const opacity = abs === 0 ? 1 : abs === 1 ? 0.72 : abs === 2 ? 0.36 : 0.14;

              return (
                <motion.button
                  key={menu.id}
                  type="button"
                  onClick={() => {
                    if (abs === 0) onOpenDetail(menu);
                    else selectIndex(i);
                  }}
                  aria-label={abs === 0 ? `Inspect ${menu.name}` : `Rotate to ${menu.name}`}
                  animate={{
                    x: xPos,
                    y: yPos,
                    scale,
                    rotate,
                    opacity,
                  }}
                  style={{ zIndex: 20 - abs * 4 }}
                  transition={
                    reduced
                      ? { duration: 0.12 }
                      : { type: "spring", stiffness: 260, damping: 28, mass: 0.75 }
                  }
                  className="absolute flex w-[210px] cursor-pointer flex-col items-center bg-transparent sm:w-[330px]"
                >
                  {menu.image && (
                    <img
                      src={menu.image.local_path}
                      alt=""
                      width={800}
                      height={800}
                      draggable={false}
                      className="h-[265px] w-[210px] object-contain sm:h-[360px] sm:w-[360px]"
                    />
                  )}
                </motion.button>
              );
            })}
          </div>

          <p className="relative z-20 mx-auto mb-3 max-w-[38ch] text-center text-xs font-medium text-[#111211]/65 sm:hidden">
            {active.ingredients.slice(0, 4).join(" · ")}
          </p>

          {/* Full-bleed Bottom Architectural Wheel Bar */}
          <div className="relative z-20 mx-auto flex w-full max-w-[1380px] items-center justify-between gap-3 border-t border-[#111211]/12 pt-5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectIndex(safeIdx - 1)}
                aria-label="Rotate wheel left"
                className="pressable inline-flex h-control w-control cursor-pointer items-center justify-center rounded-pill bg-[#111211] text-[#F5F3EE]"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => selectIndex(safeIdx + 1)}
                aria-label="Rotate wheel right"
                className="pressable inline-flex h-control w-control cursor-pointer items-center justify-center rounded-pill bg-[#111211] text-[#F5F3EE]"
              >
                <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <div className="min-w-0 text-center">
              <div className="text-md leading-tight sm:text-xl font-black tracking-tight text-[#111211]">
                {active.name}
              </div>
              <div className="text-xs font-semibold text-[#111211]/60">
                {PILLAR_COMPACT[active.top_benefit]} {active.benefit_scores[active.top_benefit]}/5
                {active.calories_250ml !== null ? `, ${active.calories_250ml} kcal` : ""}
              </div>
            </div>

            <Link
              href={`/drink/${active.id}`}
              className="pressable inline-flex h-control shrink-0 items-center gap-1.5 rounded-pill bg-[#111211] px-4 sm:px-5 text-xs font-bold text-[#F5F3EE]"
            >
              <span>
                Open<span className="max-sm:sr-only"> dossier</span>
              </span>
              <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
