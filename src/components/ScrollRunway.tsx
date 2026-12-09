"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { PILLAR_COMPACT } from "@/lib/constants";
import type { RejuveMenu } from "@/lib/types";

interface ScrollRunwayProps {
  menus: RejuveMenu[];
  onSkipToCatalog: () => void;
}

/* Seamless Alabaster Bottle Runway:
 * - Zero card boxes, zero borders, zero ghost numerals or non-UX ornaments
 * - 12 real Re.juve studio bottles float freely on #F5F3EE via mix-blend-multiply
 * - Vertical scroll glides the entire bottle fleet horizontally with live velocity skewX */
export function ScrollRunway({ menus, onSkipToCatalog }: ScrollRunwayProps) {
  const reduced = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress, scrollY } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.45,
  });

  const scrollVelocity = useVelocity(scrollY);
  const rawSkew = useTransform(scrollVelocity, [-1600, 0, 1600], [5, 0, -5]);
  const smoothSkew = useSpring(rawSkew, { stiffness: 240, damping: 28 });

  const x = useTransform(smoothProgress, [0, 1], ["2%", "-66%"]);

  if (menus.length === 0) return null;

  return (
    <section
      ref={trackRef}
      aria-label="Floating cold-pressed bottle shopcase runway"
      className={
        reduced
          ? "relative w-full bg-[#F5F3EE] py-20 text-[#111211]"
          : "relative h-[240vh] w-full bg-[#F5F3EE] text-[#111211]"
      }
    >
      <div
        className={
          reduced
            ? "mx-auto max-w-[1360px] px-6 sm:px-10"
            : "sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden pt-18 pb-8 md:pt-10"
        }
      >
        {/* Clean chapter heading */}
        <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-end justify-between gap-4 px-6 sm:px-10">
          <h2 className="allo-display text-[clamp(32px,4.8vw,64px)] leading-[0.94] font-black tracking-[-0.045em] text-[#111211]">
            Twelve raw{" "}
            <span className="font-normal italic text-[#111211]/55">icons</span>
          </h2>

          <button
            type="button"
            onClick={onSkipToCatalog}
            className="pressable inline-flex h-10 cursor-pointer items-center gap-2 text-xs font-bold tracking-wide text-[#111211]/65 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#111211]"
          >
            <span>Jump to all 76</span>
            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>

        {/* Borderless Floating Cutout Bottles Gliding Horizontally */}
        <div
          className={
            reduced ? "mt-10 overflow-x-auto pb-4" : "my-auto overflow-hidden px-6 sm:px-10"
          }
        >
          <motion.div
            style={reduced ? undefined : { x, skewX: smoothSkew }}
            className="flex w-max items-center gap-12 will-change-transform sm:gap-16"
          >
            {menus.map((menu, i) => (
              <Link
                key={menu.id}
                href={`/drink/${menu.id}`}
                className={
                  i % 2 === 1
                    ? "group relative flex w-[250px] shrink-0 translate-y-6 flex-col items-center text-center sm:w-[290px]"
                    : "group relative flex w-[250px] shrink-0 -translate-y-4 flex-col items-center text-center sm:w-[290px]"
                }
              >
                {/* Pure Borderless Floating Studio Cutout Bottle (mix-blend-multiply) */}
                {menu.image && (
                  <div className="relative z-10 aspect-square w-full transition-transform duration-500 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-3 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]">
                    <img
                      src={menu.image.local_path}
                      alt=""
                      width={640}
                      height={640}
                      loading={i < 5 ? "eager" : "lazy"}
                      className="bottle-cutout h-full w-full object-contain"
                    />
                  </div>
                )}

                {/* Whisper-clean gallery label */}
                <div className="relative z-10 mt-2 grid gap-1">
                  <div className="inline-flex items-center justify-center gap-1.5">
                    <h3 className="text-lg font-extrabold tracking-tight text-[#111211]">
                      {menu.name}
                    </h3>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-4 w-4 text-[#111211]/45 transition-transform duration-200 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#111211]"
                      strokeWidth={2}
                    />
                  </div>
                  <div className="flex items-center justify-center gap-3 text-xs font-medium text-[#111211]/55">
                    <span>
                      {PILLAR_COMPACT[menu.top_benefit]}{" "}
                      {menu.benefit_scores[menu.top_benefit]}/5
                    </span>
                    {menu.calories_250ml !== null && <span>{menu.calories_250ml} kcal</span>}
                  </div>
                </div>
              </Link>
            ))}
          </motion.div>
        </div>

        {/* Functional runway scroll progress */}
        {!reduced && (
          <div className="mx-auto flex w-full max-w-[1360px] items-center gap-4 px-6 sm:px-10">
            <div className="h-[2px] flex-1 overflow-hidden bg-[#111211]/10">
              <motion.div
                style={{ scaleX: smoothProgress }}
                className="h-full w-full origin-left bg-[#111211]"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
