"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, RotateCcw, Shuffle } from "lucide-react";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { EASE_OUT, PILLAR_COMPACT, UI_SPRING } from "@/lib/constants";
import { drawClosedSpline, sampleClosedSpline } from "@/lib/spline";
import { compactPolarRadius, drawPolarLabel } from "@/lib/polarLabel";
import { playSwitch, playTick } from "@/lib/sound";
import { useCanvasStage } from "@/lib/useCanvasStage";
import { cx } from "@/lib/cx";
import type { BenefitPillar, RejuveMenu } from "@/lib/types";

interface CompareViewProps {
  allMenus: RejuveMenu[];
  pillars: BenefitPillar[];
  compareIds: string[];
  onSetSlot: (slotIndex: number, menuId: string | null) => void;
  onSetCompareIds: (ids: string[]) => void;
  onResetCompare: () => void;
  onOpenDetail: (menu: RejuveMenu) => void;
}

const SLOT_HEX = ["#20B480", "#EB6834", "#9085E9"];
const DEFAULT_COMPARE_IDS = ["asian-green", "firey-beat", "chocolate-high-almond"];

const DUEL_PRESETS: Array<{ label: string; ids: string[] }> = [
  { label: "Greens vs Beetroot", ids: ["asian-green", "firey-beat", "tropic-chia"] },
  { label: "Citrus & Glow", ids: ["u-glw", "tropic-orange", "crush-watermelon"] },
  { label: "Spiced Jamu Shots", ids: ["turmeric-ginger-shot", "galanga-ginger-shot", "celery-ginger-shot"] },
  { label: "Cacao & Protein", ids: ["chocolate-high-almond", "chocolate-high", "almond-milk"] },
];

/* ============================================================================
 * 60FPS HARMONIC INTERFERENCE & POLAR MORPHING COMPARISON ASTROLABE
 * - Smooth per-vertex spring morphing whenever any bottle changes
 * - Overlapping breathing smooth Catmull-Rom harmonic waves for up to 3 bottles
 * - Orbiting luminous telemetry photons tracing every bottle's live spline
 * - Interactive 8-sector angular hover needle syncing directly with physical bottles
 * ============================================================================ */
function CompareHarmonicCanvas({
  series,
  pillars,
  activeAxisIdx,
  onHoverAxis,
}: {
  series: Array<{ menu: RejuveMenu; color: string; slotIdx: number }>;
  pillars: BenefitPillar[];
  activeAxisIdx: number | null;
  onHoverAxis: (idx: number | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  // Persistent spring-interpolated scores for 3 slots x 8 pillars
  const curScoresRef = useRef<number[][]>([
    [3, 3, 3, 3, 3, 3, 3, 3],
    [3, 3, 3, 3, 3, 3, 3, 3],
    [3, 3, 3, 3, 3, 3, 3, 3],
  ]);
  const seriesRef = useRef(series);
  seriesRef.current = series;
  const axisRef = useRef(activeAxisIdx);
  axisRef.current = activeAxisIdx;
  const drawRef = useRef<(() => void) | null>(null);

  const { width: W, compact, visibleRef } = useCanvasStage(canvasRef, 680, 560);
  const maxR = compact ? compactPolarRadius(W) : 166;
  const H = compact ? (maxR + 42) * 2 : 480;
  const cx = W / 2;
  const cy = H / 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let t = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const list = seriesRef.current;
      const n = pillars.length;
      const lockedAxis = axisRef.current;

      // 1. Rotating calibrated outer horology degree ticks
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(reduced ? 0 : -t * 0.05);
      for (let k = 0; k < 64; k++) {
        const a = (Math.PI * 2 * k) / 64;
        const major = k % 8 === 0;
        const r1 = maxR + (compact ? 4 : 10);
        const r2 = r1 + (compact ? (major ? 6 : 3) : major ? 10 : 4);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.strokeStyle = major ? "rgba(245,243,238,0.32)" : "rgba(245,243,238,0.1)";
        ctx.lineWidth = major ? 1.4 : 0.9;
        ctx.stroke();
      }
      ctx.restore();

      // 2. Concentric score circles (1..5)
      for (let lv = 1; lv <= 5; lv++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (lv / 5) * maxR, 0, Math.PI * 2);
        ctx.strokeStyle = lv === 5 ? "rgba(245,243,238,0.15)" : "rgba(245,243,238,0.06)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3. Radial spokes + interactive pillar labels
      ctx.font = '700 11.5px "Allo", ui-sans-serif, system-ui, sans-serif';
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        const isHot = lockedAxis === i;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * (maxR + (compact ? 4 : 10)), cy + Math.sin(a) * (maxR + (compact ? 4 : 10)));
        ctx.strokeStyle = isHot ? "rgba(245,243,238,0.65)" : "rgba(245,243,238,0.08)";
        ctx.lineWidth = isHot ? 1.8 : 1;
        ctx.stroke();

        ctx.fillStyle = isHot ? "#F5F3EE" : "rgba(245,243,238,0.62)";
        drawPolarLabel(ctx, PILLAR_COMPACT[pillars[i].key], a, cx, cy, maxR, compact, {
          x: 44,
          y: 34,
        });
      }

      // 4. Smoothly morph each bottle's 8-axis spline & draw interference waves
      const computedPolys: Array<{
        pts: Array<{ x: number; y: number }>;
        color: string;
        slotIdx: number;
      }> = [];

      list.forEach((s, idx) => {
        const cur = curScoresRef.current[idx] ?? [0, 0, 0, 0, 0, 0, 0, 0];
        const pts: Array<{ x: number; y: number }> = [];

        for (let i = 0; i < n; i++) {
          const target = s.menu.benefit_scores[pillars[i].key] ?? 0;
          cur[i] += (target - cur[i]) * (reduced ? 1 : 0.14);
          const a = (Math.PI * 2 * i) / n - Math.PI / 2;
          const harmonic = reduced ? 0 : Math.sin(t * 2.1 + i * 0.95 + idx * 2.1) * 3.2;
          const rr = Math.max(12, (cur[i] / 5) * maxR + harmonic);
          pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
        }

        curScoresRef.current[idx] = cur;
        computedPolys.push({ pts, color: s.color, slotIdx: s.slotIdx });

        // Translucent radial fill + luminous contour stroke
        const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR);
        grad.addColorStop(0, `${s.color}38`);
        grad.addColorStop(1, `${s.color}0E`);
        drawClosedSpline(ctx, pts);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Orbiting glowing photon particles along each bottle's smooth contour
        if (!reduced) {
          const beads = 8;
          const dir = idx % 2 === 0 ? 1 : -1;
          for (let b = 0; b < beads; b++) {
            const u = (t * 0.075 * dir + b / beads + idx * 0.17) % 1;
            const pt = sampleClosedSpline(pts, u);
            const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 6.5);
            g.addColorStop(0, "#FFFFFF");
            g.addColorStop(0.45, s.color);
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 6.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      // 5. Harmonic delta bridge tendrils between Slot A & Slot B on every strong gap
      if (computedPolys.length >= 2) {
        const pA = computedPolys[0].pts;
        const pB = computedPolys[1].pts;
        for (let i = 0; i < n; i++) {
          const d = Math.hypot(pA[i].x - pB[i].x, pA[i].y - pB[i].y);
          if (d > 24 || lockedAxis === i) {
            ctx.beginPath();
            ctx.moveTo(pA[i].x, pA[i].y);
            ctx.lineTo(pB[i].x, pB[i].y);
            ctx.strokeStyle =
              lockedAxis === i ? "rgba(245,243,238,0.85)" : "rgba(245,243,238,0.2)";
            ctx.lineWidth = lockedAxis === i ? 2 : 1;
            ctx.stroke();
          }
        }
      }

      // 6. Active hovered axis vertex beacons
      if (lockedAxis !== null) {
        for (const poly of computedPolys) {
          const pt = poly.pts[lockedAxis];
          if (!pt) continue;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
          ctx.fillStyle = "#F5F3EE";
          ctx.fill();
          ctx.strokeStyle = poly.color;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }

      // Center core ring
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#090A09";
      ctx.fill();
      ctx.strokeStyle = "rgba(245,243,238,0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    const loop = () => {
      if (!document.hidden && visibleRef.current) {
        t += 0.02;
        draw();
      }
      if (!reduced) raf = requestAnimationFrame(loop);
    };

    drawRef.current = draw;
    draw();
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      drawRef.current = null;
    };
  }, [pillars, reduced, W, H, cx, cy, maxR, compact, visibleRef]);

  useEffect(() => {
    if (reduced) drawRef.current?.();
  }, [reduced, series, activeAxisIdx]);

  const handlePointer = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
    const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
    if (Math.hypot(mx - cx, my - cy) < 26) {
      onHoverAxis(null);
      return;
    }
    let a = Math.atan2(my - cy, mx - cx) + Math.PI / 2;
    if (a < 0) a += Math.PI * 2;
    const sector = Math.round((a / (Math.PI * 2)) * pillars.length) % pillars.length;
    if (sector !== activeAxisIdx) {
      playTick(sector % 6);
      onHoverAxis(sector);
    }
  };

  return (
    <div className="atlas-coord-grid relative overflow-hidden rounded-[28px] bg-[#0B0C0B] px-2 py-4 sm:p-4 text-[#F5F3EE]">
      <div className="flex min-h-5 items-center justify-between gap-3 px-3 pb-2 text-xs text-[#F5F3EE]/65 sm:px-2 sm:pb-1">
        <span>
          <span className="pointer-coarse:hidden">Sweep around</span>
          <span className="hidden pointer-coarse:inline">Tap</span> any axis to spotlight the winning bottle
        </span>
        {activeAxisIdx !== null && pillars[activeAxisIdx] && (
          <span className="shrink-0 font-bold text-[#F5F3EE]">
            {PILLAR_COMPACT[pillars[activeAxisIdx].key]}
          </span>
        )}
      </div>
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointer}
        onClick={handlePointer}
        onPointerLeave={(e) => {
          // A lifted finger also "leaves"; keep what was tapped on screen
          if (e.pointerType === "mouse") onHoverAxis(null);
        }}
        role="img"
        aria-label="Interactive 60fps harmonic interference bottle comparison astrolabe"
        style={{ aspectRatio: `${W} / ${H}` }}
        className="block w-full cursor-crosshair touch-pan-y"
      />
    </div>
  );
}

/* ============================================================================
 * REVAMPED AWWWARDS COMPARE STUDIO (Complex 60fps Harmonic Duel + Kinetic Bars)
 * ============================================================================ */
export function CompareView({
  allMenus,
  pillars,
  compareIds,
  onSetSlot,
  onSetCompareIds,
  onResetCompare,
  onOpenDetail,
}: CompareViewProps) {
  const reduced = usePrefersReducedMotion();
  const [hoveredAxisIdx, setHoveredAxisIdx] = useState<number | null>(null);
  const [diffOnly, setDiffOnly] = useState(false);

  const menuById = useMemo(() => new Map(allMenus.map((m) => [m.id, m])), [allMenus]);

  const activeSlots = useMemo(() => {
    const src = compareIds.length > 0 ? compareIds : DEFAULT_COMPARE_IDS;
    return [src[0] ?? "", src[1] ?? "", src[2] ?? ""];
  }, [compareIds]);

  const selectedMenus = useMemo(
    () =>
      activeSlots
        .map((id, idx) => {
          const menu = id ? menuById.get(id) : undefined;
          return menu ? { menu, color: SLOT_HEX[idx], slotIdx: idx } : null;
        })
        .filter((x): x is { menu: RejuveMenu; color: string; slotIdx: number } => Boolean(x)),
    [activeSlots, menuById]
  );

  const selectOptions = useMemo<CustomSelectOption[]>(
    () => [
      { value: "", label: "None" },
      ...[...allMenus]
        .sort(
          (a, b) =>
            Number(Boolean(b.image)) - Number(Boolean(a.image)) || a.name.localeCompare(b.name)
        )
        .map((m) => ({
          value: m.id,
          label: m.name,
          meta: m.calories_250ml !== null ? `${m.calories_250ml} kcal` : `${m.total_benefit_score}/40`,
        })),
    ],
    [allMenus]
  );

  // Determine winning menu id on currently hovered axis (or total score at rest)
  const winningMenuIds = useMemo(() => {
    if (selectedMenus.length === 0) return new Set<string>();
    const key = hoveredAxisIdx !== null ? pillars[hoveredAxisIdx]?.key : null;
    const vals = selectedMenus.map((s) =>
      key ? (s.menu.benefit_scores[key] ?? 0) : s.menu.total_benefit_score
    );
    const maxVal = Math.max(...vals);
    return new Set(
      selectedMenus.filter((_, i) => vals[i] === maxVal).map((s) => s.menu.id)
    );
  }, [selectedMenus, hoveredAxisIdx, pillars]);

  // Shared natural botanicals across active formulas
  const sharedBotanicals = useMemo(() => {
    if (selectedMenus.length < 2) return [] as string[];
    const sets = selectedMenus.map((s) => new Set(s.menu.canonical_ingredients));
    return [...sets[0]].filter((ing) => sets.every((set) => set.has(ing)));
  }, [selectedMenus]);

  const applyPreset = (ids: string[]) => {
    playSwitch();
    onSetCompareIds(ids);
  };

  const randomizeDuel = () => {
    playSwitch();
    const withPhoto = allMenus.filter((m) => Boolean(m.image));
    const pool = [...(withPhoto.length >= 3 ? withPhoto : allMenus)];
    const picks: RejuveMenu[] = [];
    for (let k = 0; k < 3 && pool.length > 0; k++) {
      const r = Math.floor(Math.random() * pool.length);
      picks.push(pool.splice(r, 1)[0]);
    }
    onSetCompareIds(picks.map((p) => p.id));
  };

  const visiblePillars = useMemo(() => {
    if (!diffOnly || selectedMenus.length < 2) return pillars;
    return pillars.filter((p) => {
      const vals = selectedMenus.map((s) => s.menu.benefit_scores[p.key] ?? 0);
      return new Set(vals).size > 1;
    });
  }, [pillars, diffOnly, selectedMenus]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 sm:gap-8">
      {/* Quick Iconic Duel Presets + Randomize + Slot Selectors */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:gap-4">
        <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <div className="scroll-strip items-center gap-1.5 max-sm:-mx-5 max-sm:px-5 max-sm:pr-10 max-sm:scroll-fade-x sm:flex-wrap">
            <button
              type="button"
              onClick={randomizeDuel}
              className="pressable inline-flex h-control-sm shrink-0 cursor-pointer items-center gap-1.5 rounded-pill bg-primary px-3.5 text-xs font-bold whitespace-nowrap text-on-primary sm:hidden"
            >
              <Shuffle aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Shuffle</span>
            </button>
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playSwitch();
                  onResetCompare();
                }}
                aria-label="Reset default comparison"
                className="pressable inline-flex h-control-sm w-control-sm shrink-0 cursor-pointer items-center justify-center rounded-pill bg-surface text-muted sm:hidden"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
            {DUEL_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.ids)}
                className="pressable inline-flex h-control-sm shrink-0 cursor-pointer items-center rounded-pill bg-surface px-3.5 text-xs font-bold whitespace-nowrap text-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={randomizeDuel}
              className="pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill bg-primary px-3.5 text-xs font-bold text-on-primary"
            >
              <Shuffle aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Shuffle duel</span>
            </button>
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playSwitch();
                  onResetCompare();
                }}
                aria-label="Reset default comparison"
                className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill bg-surface text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>

        {/* 3 Color-Coded Formula Pickers — compact inline color dot inside select on phones */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          {[0, 1, 2].map((slotIdx) => (
            <div key={slotIdx} className="grid gap-1.5">
              <div className="hidden items-center gap-2 text-xs font-bold text-muted sm:flex">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-4 rounded-pill"
                  style={{ backgroundColor: SLOT_HEX[slotIdx] }}
                />
                <span>Formula {slotIdx + 1}</span>
              </div>
              <CustomSelect
                ariaLabel={`Select formula ${slotIdx + 1} to compare`}
                leadingDot={SLOT_HEX[slotIdx]}
                value={activeSlots[slotIdx]}
                options={selectOptions}
                onChange={(val) => {
                  playTick(slotIdx);
                  onSetSlot(slotIdx, val || null);
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* MAIN COMPLEX STAGE: 60fps Harmonic Interference Astrolabe (Left) + Animated Physical Bottle Pedestal (Right) */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <CompareHarmonicCanvas
          series={selectedMenus}
          pillars={pillars}
          activeAxisIdx={hoveredAxisIdx}
          onHoverAxis={setHoveredAxisIdx}
        />

        {/* Right: Physical Floating Bottle Duel Stage — winning bottle springs upward dynamically! */}
        <div className="flex flex-col justify-between gap-6 rounded-[28px] bg-sunken p-4 sm:p-6">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-bold text-muted">
              {hoveredAxisIdx !== null && pillars[hoveredAxisIdx]
                ? `Leader on ${PILLAR_COMPACT[pillars[hoveredAxisIdx].key]}`
                : "Overall benefit index"}
            </span>
            <span className="text-xs font-semibold text-muted">
              {selectedMenus.length} active
            </span>
          </div>

          {/* Floating studio bottles side by side */}
          <div
            className={cx(
              "grid flex-1 items-start gap-2 pt-3 sm:items-end sm:gap-4 sm:pt-2",
              selectedMenus.length === 1
                ? "grid-cols-1"
                : selectedMenus.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
            )}
          >
            {selectedMenus.map(({ menu, color, slotIdx }) => {
              const isLeader = winningMenuIds.has(menu.id);
              const focusKey = hoveredAxisIdx !== null ? pillars[hoveredAxisIdx]?.key : null;
              const liveVal = focusKey
                ? (menu.benefit_scores[focusKey] ?? 0)
                : menu.total_benefit_score;

              return (
                <motion.div
                  key={`${slotIdx}-${menu.id}`}
                  layout={reduced ? false : "position"}
                  animate={{
                    opacity: hoveredAxisIdx !== null && !isLeader ? 0.48 : 1,
                  }}
                  transition={reduced ? { duration: 0.1 } : UI_SPRING}
                  className="flex min-w-0 flex-col items-center text-center"
                >
                  {/* Floating bottle cutout — only the bottle lifts on lead so scores & labels stay cleanly aligned */}
                  <motion.button
                    type="button"
                    onClick={() => onOpenDetail(menu)}
                    aria-label={`Inspect ${menu.name}`}
                    animate={{
                      y: isLeader && !reduced ? -8 : 0,
                      scale: isLeader && !reduced ? 1.05 : 0.96,
                    }}
                    transition={reduced ? { duration: 0.1 } : UI_SPRING}
                    className="bottle-stage-blend relative flex aspect-[4/5] w-full max-w-[160px] cursor-pointer items-center justify-center rounded-[18px] bg-bottle-plinth p-1"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {menu.image ? (
                        <motion.img
                          key={menu.id}
                          src={menu.image.local_path}
                          alt={menu.name}
                          width={320}
                          height={320}
                          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.92 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.92 }}
                          transition={{ duration: 0.24, ease: EASE_OUT }}
                          className="bottle-cutout h-full w-full object-contain"
                        />
                      ) : (
                        <span className="text-2xl font-black text-muted/40">
                          {menu.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </AnimatePresence>
                  </motion.button>

                  {/* Color underline + live animated score */}
                  <span
                    aria-hidden="true"
                    className="mt-3 h-[3px] w-10 rounded-pill"
                    style={{ backgroundColor: color }}
                  />

                  <div className="mt-2.5 text-[28px] leading-none font-black tracking-[-0.04em] text-text">
                    <AnimatedNumber value={liveVal} />
                    <span className="text-xs font-bold text-muted">
                      {focusKey ? "/5" : "/40"}
                    </span>
                  </div>

                  <Link
                    href={`/drink/${menu.id}`}
                    className="mt-1 inline-flex max-w-full items-center gap-1 py-1 text-xs font-extrabold text-text hover:underline sm:py-0"
                  >
                    <span className="line-clamp-2 sm:line-clamp-1">{menu.name}</span>
                    <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0 opacity-60 max-sm:hidden" strokeWidth={2} />
                  </Link>

                  <span className="text-xs font-semibold text-muted">
                    {menu.calories_250ml !== null ? `${menu.calories_250ml} kcal` : menu.category}
                  </span>
                </motion.div>
              );
            })}
          </div>

          {/* Shared vs unique natural botanicals footer */}
          {selectedMenus.length >= 2 && (
            <div className="border-t border-border pt-4 text-xs">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-bold text-text">Shared botanicals:</span>
                <span className="text-muted">
                  {sharedBotanicals.length > 0
                    ? sharedBotanicals.join(", ")
                    : "Distinct botanical compositions"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* KINETIC 8-AXIS TUG-OF-WAR BENEFIT COMPARISON BARS (Synced live with Astrolabe!) */}
      <div className="grid gap-4 rounded-[28px] bg-surface p-4 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-black tracking-tight text-text">
            Axis-by-axis breakdown
          </span>
          <button
            type="button"
            aria-pressed={diffOnly}
            onClick={() => {
              playSwitch();
              setDiffOnly((v) => !v);
            }}
            className={cx(
              "pressable inline-flex h-control-sm cursor-pointer items-center rounded-pill px-3.5 text-xs font-bold transition-colors",
              diffOnly
                ? "bg-primary text-on-primary"
                : "bg-sunken text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
            )}
          >
            {diffOnly ? "Showing differences" : "Differences only"}
          </button>
        </div>

        <div className="grid gap-2">
          <AnimatePresence initial={false}>
            {visiblePillars.map((pillar) => {
              const pIdx = pillars.findIndex((x) => x.key === pillar.key);
              const isHot = hoveredAxisIdx === pIdx;
              const scores = selectedMenus.map((s) => s.menu.benefit_scores[pillar.key] ?? 0);
              const maxScore = Math.max(...scores, 0);

              return (
                <motion.div
                  key={pillar.key}
                  layout={reduced ? false : "position"}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") setHoveredAxisIdx(pIdx);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === "mouse") setHoveredAxisIdx(null);
                  }}
                  onClick={() => {
                    playTick(pIdx % 6);
                    setHoveredAxisIdx((cur) => (cur === pIdx ? null : pIdx));
                  }}
                  className={cx(
                    "grid cursor-pointer grid-cols-[88px_minmax(0,1fr)] items-center gap-3 rounded-[14px] px-2.5 py-2.5 transition-colors sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4 sm:px-3",
                    isHot ? "bg-sunken" : "bg-transparent"
                  )}
                >
                  <span className="truncate text-xs font-extrabold text-text">
                    {PILLAR_COMPACT[pillar.key]}
                  </span>

                  <div className="grid gap-1.5">
                    {selectedMenus.map(({ menu, color }, sIdx) => {
                      const val = scores[sIdx] ?? 0;
                      const isWin = val === maxScore && maxScore > 0;
                      return (
                        <div
                          key={`${pillar.key}-${menu.id}`}
                          className="grid grid-cols-[minmax(0,1fr)_14px] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_28px] sm:gap-3"
                        >
                          <div className="relative h-2 w-full overflow-hidden rounded-pill bg-sunken">
                            <motion.div
                              initial={false}
                              animate={{ width: `${(val / 5) * 100}%` }}
                              transition={
                                reduced ? { duration: 0 } : { duration: 0.42, ease: EASE_OUT }
                              }
                              style={{ backgroundColor: color, opacity: isWin ? 1 : 0.48 }}
                              className="h-full rounded-pill"
                            />
                          </div>
                          <span
                            className={cx(
                              "text-right text-xs",
                              isWin ? "font-black text-text" : "font-semibold text-muted"
                            )}
                          >
                            {val}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
