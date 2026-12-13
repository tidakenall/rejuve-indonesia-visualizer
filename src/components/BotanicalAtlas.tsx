"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Compass,
  GitBranch,
  Orbit,
  RotateCcw,
  Target,
} from "lucide-react";
import { MorphingRadar } from "@/components/charts/MorphingRadar";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  CATEGORY_SHORT,
  EASE_OUT,
  PILLAR_COLOR,
  PILLAR_COMPACT,
  PILLAR_HEX,
  UI_SPRING,
} from "@/lib/constants";
import { drawClosedSpline, sampleClosedSpline } from "@/lib/spline";
import { compactPolarRadius, drawPolarLabel } from "@/lib/polarLabel";
import { playSwitch, playTick } from "@/lib/sound";
import { useCanvasStage } from "@/lib/useCanvasStage";
import { cx } from "@/lib/cx";
import type {
  BenefitPillar,
  BenefitPillarKey,
  IngredientStat,
  RejuveDataset,
  RejuveMenu,
} from "@/lib/types";

type AtlasLens = "constellation" | "density" | "spectrum" | "lineage";

const LENSES: Array<{ id: AtlasLens; label: string; icon: typeof Orbit }> = [
  { id: "constellation", label: "Constellation", icon: Orbit },
  { id: "density", label: "Gravity field", icon: Target },
  { id: "spectrum", label: "Spectrum bloom", icon: Compass },
  { id: "lineage", label: "Lineage river", icon: GitBranch },
];

const CATEGORY_HEX: Record<string, string> = {
  "Cold-Pressed Juice": "#20B480",
  "Cold-Pressed Elixirs": "#EB6834",
  "Wellness SHOTs": "#EDA100",
  Smoothies: "#E87BA4",
  "Plant-Based Milk": "#9085E9",
  "Cold-Pressed Coffee": "#C28E62",
  "Healthy Snacks": "#5CAEB3",
};

interface BotanicalAtlasProps {
  dataset: RejuveDataset;
  onOpenDetail: (menu: RejuveMenu) => void;
  onFilterIngredient: (ingredient: string) => void;
  onFilterCategoryPillar: (category: string, pillar: BenefitPillarKey | null) => void;
}

interface SimNode {
  id: string;
  label: string;
  kind: "pillar" | "ingredient";
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  w: number;
  h: number;
  colorIndex: number;
  phase: number;
}

interface SimEdge {
  from: string;
  to: string;
  weight: number;
  colorIndex: number;
}

/* ============================================================================
 * LENS 1: 60FPS LIVING SYNAPTIC ORBITAL CONSTELLATION
 * - Continuous harmonic orbital breathing + rotating astrolabe sweep beam
 * - Traveling luminous nutrient photon pulses racing along curved Bézier filaments
 * - Interactive grab-and-flick force physics + pointer gravity ripple
 * ============================================================================ */
function ObsidianConstellationCanvas({
  ingredients,
  pillars,
  strengthMap,
  selectedId,
  onSelect,
}: {
  ingredients: IngredientStat[];
  pillars: BenefitPillar[];
  strengthMap: Map<string, Record<BenefitPillarKey, number>>;
  selectedId: string;
  onSelect: (id: string, kind: "ingredient" | "pillar") => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const [resetTick, setResetTick] = useState(0);
  const { width: W, compact, visibleRef } = useCanvasStage(canvasRef, 880, 620);
  const H = compact ? 560 : 540;

  const topIngredients = useMemo(() => ingredients.slice(0, 14), [ingredients]);
  const nodesRef = useRef<SimNode[]>([]);
  const edgesRef = useRef<SimEdge[]>([]);
  const dragIdRef = useRef<string | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const hoverIdRef = useRef<string | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const selectedRef = useRef<string>(selectedId);
  selectedRef.current = selectedId;
  const drawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = W / 2;
    const cy = H / 2;

    /* Compact: the rings become a tall oval. Ingredients run down both sides with one at each
     * end, pillars zigzag through the middle, so no two capsules share a spot on a phone. */
    const tight = compact && W < 300;
    const charW = tight ? 5.7 : 6.2;
    const capPad = tight ? 14 : 20;
    const sideX = W / 2 - (tight ? 40 : 55);
    const ringA = compact ? { x: 64, y: 188 } : { x: 146, y: 116 };
    const ringB = compact ? { x: sideX, y: 256 } : { x: 336, y: 214 };
    const edgePad = compact ? 2 : 10;
    const restLength = compact ? 150 : 185;
    const pull = compact ? 0.0005 : 0.0022;

    const nodes: SimNode[] = [];
    pillars.forEach((p, i) => {
      const a = (Math.PI * 2 * i) / pillars.length - Math.PI / 2;
      const hx = compact ? cx + (i % 2 ? 1 : -1) * (tight ? 10 : 18) : cx + Math.cos(a) * ringA.x;
      const hy = compact ? cy + (i - (pillars.length - 1) / 2) * 52 : cy + Math.sin(a) * ringA.y;
      const label = PILLAR_COMPACT[p.key];
      nodes.push({
        id: p.key,
        label,
        kind: "pillar",
        x: hx,
        y: hy,
        vx: 0,
        vy: 0,
        homeX: hx,
        homeY: hy,
        w: compact ? label.length * charW + capPad : Math.max(82, label.length * 7.8 + 26),
        h: 30,
        colorIndex: i,
        phase: i * 0.9,
      });
    });

    topIngredients.forEach((ing, i) => {
      const a = (Math.PI * 2 * i) / topIngredients.length - Math.PI / 2 + 0.14;
      const perSide = (topIngredients.length - 2) / 2;
      const isEnd = i === 0 || i === perSide + 1;
      const onRight = i <= perSide;
      const row = onRight ? i - 1 : topIngredients.length - 1 - i;
      const spread = (row - (perSide - 1) / 2) / Math.max(1, (perSide - 1) / 2);
      const bow = sideX - Math.abs(spread) * 5;
      const hx = !compact
        ? cx + Math.cos(a) * ringB.x
        : isEnd
          ? cx
          : cx + (onRight ? bow : -bow);
      const hy = !compact
        ? cy + Math.sin(a) * ringB.y
        : isEnd
          ? cy + (i === 0 ? -1 : 1) * (H / 2 - 24)
          : cy + spread * 196;
      const name = compact ? ing.name.replace(/^Organic (.)/, (_, c: string) => c.toUpperCase()) : ing.name;
      const maxLen = tight ? 11 : compact ? 13 : 17;
      const short = name.length > maxLen ? `${name.slice(0, maxLen - 1).trimEnd()}…` : name;
      nodes.push({
        id: ing.name,
        label: short,
        kind: "ingredient",
        x: hx,
        y: hy,
        vx: 0,
        vy: 0,
        homeX: hx,
        homeY: hy,
        w: compact ? short.length * charW + capPad : Math.max(86, short.length * 7 + 24),
        h: 28,
        colorIndex: -1,
        phase: i * 0.65,
      });
    });

    const edges: SimEdge[] = [];
    topIngredients.forEach((ing) => {
      const scores = strengthMap.get(ing.name);
      pillars.forEach((p, pIdx) => {
        const w = scores?.[p.key] ?? 0;
        if (w >= 2.95) {
          edges.push({ from: ing.name, to: p.key, weight: w, colorIndex: pIdx });
        }
      });
    });

    nodesRef.current = nodes;
    edgesRef.current = edges;

    let raf = 0;
    let t = 0;

    const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    const renderFrame = () => {
      ctx.clearRect(0, 0, W, H);

      // Rotating translucent astrolabe radar sweep beam (scaled inside bounds so edges never clip into a wedge)
      if (!reduced) {
        const sweepAngle = t * 0.55;
        const sweepR = compact ? Math.min(cx - 6, ringB.y - 12) : 350;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sweepAngle);
        const beamGrad = ctx.createLinearGradient(0, 0, sweepR, 0);
        beamGrad.addColorStop(0, "rgba(245, 243, 238, 0.08)");
        beamGrad.addColorStop(1, "rgba(245, 243, 238, 0)");
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, sweepR, -0.34, 0.03);
        ctx.closePath();
        ctx.fillStyle = beamGrad;
        ctx.fill();
        ctx.restore();
      }

      // Calibrated dual concentric harmonic ellipses + hairline degree ticks
      ctx.strokeStyle = "rgba(245, 243, 238, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, ringA.x, ringA.y, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, ringB.x, ringB.y, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Central calibrated axis hairlines
      ctx.strokeStyle = "rgba(245, 243, 238, 0.05)";
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy);
      ctx.lineTo(cx + 24, cy);
      ctx.moveTo(cx, cy - 24);
      ctx.lineTo(cx, cy + 24);
      ctx.stroke();

      const focus = hoverIdRef.current ?? selectedRef.current;
      const byId = new Map(nodes.map((n) => [n.id, n]));

      // Curved quadratic Bézier arcs + traveling glowing photon pulses
      for (let eIdx = 0; eIdx < edges.length; eIdx++) {
        const e = edges[eIdx];
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b) continue;
        const active = focus === e.from || focus === e.to;
        const col = PILLAR_HEX[e.colorIndex % PILLAR_HEX.length];

        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const verticalLink = compact && Math.abs(a.x - b.x) < 36;
        const fanSide = e.colorIndex % 2 === 0 ? -1 : 1;
        const qx = verticalLink
          ? midX + fanSide * Math.min(68, Math.max(26, Math.abs(b.y - a.y) * 0.34))
          : midX + (cx - midX) * 0.25;
        const qy = midY + (cy - midY) * 0.25;

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(qx, qy, b.x, b.y);
        ctx.strokeStyle = active ? col : "rgba(245, 243, 238, 0.075)";
        ctx.globalAlpha = active ? 0.85 : 1;
        ctx.lineWidth = active ? Math.max(1.8, (e.weight - 2.2) * 1.45) : 0.85;
        ctx.stroke();

        // Traveling photon pulses racing along active arcs (2 staggered pulses per active arc)
        if (!reduced && active) {
          const speed = 0.26 + (e.weight - 2.5) * 0.09;
          for (let p = 0; p < 2; p++) {
            const u = (t * speed + eIdx * 0.19 + p * 0.5) % 1;
            const mu = 1 - u;
            const px = mu * mu * a.x + 2 * mu * u * qx + u * u * b.x;
            const py = mu * mu * a.y + 2 * mu * u * qy + u * u * b.y;

            const glow = ctx.createRadialGradient(px, py, 0, px, py, 10);
            glow.addColorStop(0, "#FFFFFF");
            glow.addColorStop(0.4, col);
            glow.addColorStop(1, "rgba(0,0,0,0)");
            ctx.globalAlpha = 1;
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(px, py, 10, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;

      const connected = new Set<string>();
      if (focus) {
        connected.add(focus);
        for (const e of edges) {
          if (e.from === focus) connected.add(e.to);
          if (e.to === focus) connected.add(e.from);
        }
      }

      ctx.font = `700 ${tight ? 10.5 : 11.5}px "Allo", ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (const n of nodes) {
        const isPrimary = focus === n.id;
        const isLinked = connected.has(n.id);
        const x = n.x - n.w / 2;
        const y = n.y - n.h / 2;

        // Subtle breathing halo on primary active node
        if (isPrimary && !reduced) {
          const pulseR = 6 + Math.sin(t * 4) * 2.5;
          roundRect(x - pulseR, y - pulseR, n.w + pulseR * 2, n.h + pulseR * 2, (n.h + pulseR * 2) / 2);
          ctx.strokeStyle = "rgba(245, 243, 238, 0.22)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        roundRect(x, y, n.w, n.h, n.h / 2);

        if (n.kind === "pillar") {
          const pCol = PILLAR_HEX[n.colorIndex % PILLAR_HEX.length];
          ctx.fillStyle = isPrimary ? "#F5F3EE" : isLinked ? "#1A1B1A" : "#121312";
          ctx.fill();
          ctx.strokeStyle = isPrimary || isLinked ? pCol : "rgba(245,243,238,0.14)";
          ctx.lineWidth = isPrimary ? 2 : 1.25;
          ctx.stroke();

          ctx.fillStyle = isPrimary ? "#090A09" : isLinked ? "#F5F3EE" : "rgba(245,243,238,0.62)";
          ctx.fillText(n.label, n.x, n.y + 0.5);
        } else {
          ctx.fillStyle = isPrimary ? "#F5F3EE" : isLinked ? "#1E1F1E" : "#111211";
          ctx.fill();
          if (isLinked && !isPrimary) {
            ctx.strokeStyle = "rgba(245,243,238,0.34)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.fillStyle = isPrimary ? "#090A09" : isLinked ? "#F5F3EE" : "rgba(245,243,238,0.5)";
          ctx.fillText(n.label, n.x, n.y + 0.5);
        }
      }
    };

    const tick = () => {
      if (!document.hidden && visibleRef.current) {
        t += 0.018;
        const byId = new Map(nodes.map((n) => [n.id, n]));
        const ptr = pointerRef.current;

        for (const n of nodes) {
          if (dragIdRef.current === n.id) {
            n.vx = 0;
            n.vy = 0;
            continue;
          }
          // Gentle continuous harmonic orbital breathing
          const driftX = reduced ? 0 : Math.cos(t * 0.9 + n.phase) * (compact ? 2 : 5.5);
          const driftY = reduced ? 0 : Math.sin(t * 1.1 + n.phase) * 4.5;
          const targetX = n.homeX + driftX;
          const targetY = n.homeY + driftY;

          let fx = (targetX - n.x) * 0.055;
          let fy = (targetY - n.y) * 0.055;

          // Subtle pointer gravity attraction
          if (ptr.active && !reduced) {
            const dx = ptr.x - n.x;
            const dy = ptr.y - n.y;
            const d = Math.hypot(dx, dy);
            if (d > 24 && d < 140) {
              fx += (dx / d) * 0.25;
              fy += (dy / d) * 0.25;
            }
          }

          for (const e of edges) {
            if (e.from !== n.id && e.to !== n.id) continue;
            const other = byId.get(e.from === n.id ? e.to : e.from);
            if (!other) continue;
            const dx = other.x - n.x;
            const dy = other.y - n.y;
            const dist = Math.hypot(dx, dy) || 1;
            const stretch = dist - restLength;
            fx += (dx / dist) * stretch * pull;
            fy += (dy / dist) * stretch * pull;
          }

          n.vx = (n.vx + fx) * 0.84;
          n.vy = (n.vy + fy) * 0.84;
          n.x = Math.max(n.w / 2 + edgePad, Math.min(W - n.w / 2 - edgePad, n.x + n.vx));
          n.y = Math.max(n.h / 2 + 10, Math.min(H - n.h / 2 - 10, n.y + n.vy));
        }

        renderFrame();
      }
      if (!reduced) raf = requestAnimationFrame(tick);
    };

    drawRef.current = renderFrame;
    renderFrame();
    if (!reduced) raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      drawRef.current = null;
    };
  }, [topIngredients, pillars, strengthMap, reduced, resetTick, W, H, compact, visibleRef]);

  useEffect(() => {
    if (reduced) drawRef.current?.();
  }, [reduced, selectedId]);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * H,
    };
  };

  const hitTest = (x: number, y: number, generous = false): SimNode | null => {
    const nodes = nodesRef.current;
    const slopX = generous ? 14 : compact ? 10 : 2;
    const slopY = generous ? 14 : compact ? 10 : 2;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (
        x >= n.x - n.w / 2 - slopX &&
        x <= n.x + n.w / 2 + slopX &&
        y >= n.y - n.h / 2 - slopY &&
        y <= n.y + n.h / 2 + slopY
      ) {
        return n;
      }
    }
    if (!generous) return null;
    // Nearest-capsule fallback on touch so an approximate thumb tap always hits
    let best: SimNode | null = null;
    let bestDist = 42;
    for (const n of nodes) {
      const dx = Math.max(0, Math.abs(x - n.x) - n.w / 2);
      const dy = Math.max(0, Math.abs(y - n.y) - n.h / 2);
      const d = Math.hypot(dx, dy);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  };

  const tapStartRef = useRef<{ x: number; y: number; t: number } | null>(null);

  const select = (hit: SimNode) => {
    playTick(hit.kind === "pillar" ? 1 : 3);
    onSelect(hit.id, hit.kind);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== "mouse") {
      // Touch: never capture pointer or start dragging so native scroll & tap-up work 100% on iOS Safari / IG
      tapStartRef.current = { x: e.clientX, y: e.clientY, t: Date.now() };
      return;
    }
    const pt = toCanvasCoords(e.clientX, e.clientY);
    const hit = hitTest(pt.x, pt.y, false);
    if (!hit) return;
    select(hit);
    if (reduced) return;
    dragIdRef.current = hit.id;
    dragOffsetRef.current = { dx: hit.x - pt.x, dy: hit.y - pt.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    dragIdRef.current = null;
    if (e.pointerType === "mouse" || !tapStartRef.current) return;
    const start = tapStartRef.current;
    tapStartRef.current = null;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 16 && Date.now() - start.t < 650) {
      const pt = toCanvasCoords(e.clientX, e.clientY);
      const hit = hitTest(pt.x, pt.y, true);
      if (hit) select(hit);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== "mouse") return;
    const pt = toCanvasCoords(e.clientX, e.clientY);
    pointerRef.current = { x: pt.x, y: pt.y, active: true };
    if (dragIdRef.current) {
      const n = nodesRef.current.find((x) => x.id === dragIdRef.current);
      if (n) {
        n.x = Math.max(n.w / 2 + 10, Math.min(W - n.w / 2 - 10, pt.x + dragOffsetRef.current.dx));
        n.y = Math.max(n.h / 2 + 10, Math.min(H - n.h / 2 - 10, pt.y + dragOffsetRef.current.dy));
      }
      return;
    }
    const hit = hitTest(pt.x, pt.y, false);
    hoverIdRef.current = hit?.id ?? null;
  };

  return (
    <div className="atlas-coord-grid relative overflow-hidden rounded-[24px] bg-[#101110] p-2 sm:rounded-[28px] sm:p-3">
      <div className="flex items-center justify-between gap-3 px-3 pt-1 pb-2 text-xs text-[#F5F3EE]/60">
        <span>
          <span className="pointer-coarse:hidden">Drag or flick any capsule to warp live filaments</span>
          <span className="hidden pointer-coarse:inline">Tap any node</span>
        </span>
        <button
          type="button"
          onClick={() => {
            playSwitch();
            setResetTick((n) => n + 1);
          }}
          className="pressable inline-flex h-control-sm shrink-0 cursor-pointer items-center gap-1 rounded-pill bg-white/10 px-3 font-bold whitespace-nowrap text-[#F5F3EE] pointer-coarse:hidden [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
        >
          <RotateCcw aria-hidden="true" className="h-3 w-3" strokeWidth={2} />
          <span>Reset orbit</span>
        </button>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragIdRef.current = null;
          tapStartRef.current = null;
        }}
        onPointerLeave={() => {
          dragIdRef.current = null;
          hoverIdRef.current = null;
          pointerRef.current.active = false;
        }}
        role="img"
        aria-label="Interactive obsidian botanical force-physics constellation"
        style={{ aspectRatio: `${W} / ${H}` }}
        className="block w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
      />
    </div>
  );
}

/* ============================================================================
 * LENS 2: 60FPS GRAVITY FIELD & ISO-CONTOUR TOPOGRAPHY (ZERO RECTANGLES!)
 * - Animated pulsing iso-contour rings + floating double-halo orbital markers
 * - Magnetic nearest-neighbor spring reticle + luminous neighbor telemetry tethers
 * ============================================================================ */
function DensityGravityCanvas({
  menus,
  bounds,
  focusedId,
  onFocus,
}: {
  menus: RejuveMenu[];
  bounds: { minCal: number; maxCal: number; minScore: number; maxScore: number };
  focusedId: string;
  onFocus: (id: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const menusRef = useRef(menus);
  menusRef.current = menus;
  const focusedRef = useRef(focusedId);
  focusedRef.current = focusedId;

  const reticleRef = useRef<{ x: number; y: number }>({ x: 320, y: 220 });
  const drawRef = useRef<(() => void) | null>(null);

  const { width: W, compact, visibleRef } = useCanvasStage(canvasRef, 760, 580);
  const H = compact ? Math.min(400, Math.max(300, W)) : 440;
  const padL = compact ? 30 : 56;
  const padR = compact ? 12 : 28;
  const padT = compact ? 14 : 26;
  const padB = compact ? 34 : 48;

  const project = (m: RejuveMenu) => {
    const cal = m.calories_250ml ?? bounds.minCal;
    const x =
      padL +
      ((cal - bounds.minCal) / Math.max(1, bounds.maxCal - bounds.minCal)) * (W - padL - padR);
    const y =
      H -
      padB -
      ((m.total_benefit_score - bounds.minScore) /
        Math.max(1, bounds.maxScore - bounds.minScore)) *
        (H - padT - padB);
    return { x, y };
  };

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
      const list = menusRef.current;

      // Pulsing iso-contour topography ripples around high-efficiency sweet spot (low kcal, high score)
      const sweetX = padL + (W - padL - padR) * 0.24;
      const sweetY = padT + (H - padT - padB) * 0.24;
      for (let rIdx = 0; rIdx < 5; rIdx++) {
        const phase = reduced ? rIdx * 0.2 : (t * 0.14 + rIdx * 0.2) % 1;
        const rx = (44 + phase * 310) * (W / 760);
        const ry = (28 + phase * 195) * (H / 440);
        ctx.beginPath();
        ctx.ellipse(sweetX, sweetY, rx, ry, -0.22, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(32, 180, 128, ${((1 - phase) * 0.2).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Axis baselines & ticks
      ctx.strokeStyle = "rgba(245, 243, 238, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, H - padB);
      ctx.lineTo(W - padR, H - padB);
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, H - padB);
      ctx.stroke();

      ctx.font = '600 11px "Allo", ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = "rgba(245, 243, 238, 0.45)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const cal of compact ? [60, 140, 220, 300] : [60, 140, 220, 300, 380]) {
        const tx =
          padL +
          ((cal - bounds.minCal) / Math.max(1, bounds.maxCal - bounds.minCal)) *
            (W - padL - padR);
        if (tx < padL || tx > W - padR) continue;
        ctx.strokeStyle = "rgba(245, 243, 238, 0.05)";
        ctx.beginPath();
        ctx.moveTo(tx, padT);
        ctx.lineTo(tx, H - padB);
        ctx.stroke();
        ctx.fillText(compact ? `${cal}` : `${cal} kcal`, tx, H - padB / 2);
      }

      if (compact) {
        ctx.textAlign = "right";
        ctx.fillText("kcal", W - 2, H - padB / 2);
      }

      ctx.textAlign = "right";
      for (const sc of [15, 20, 25, 30, 35]) {
        const ty =
          H -
          padB -
          ((sc - bounds.minScore) / Math.max(1, bounds.maxScore - bounds.minScore)) *
            (H - padT - padB);
        ctx.strokeStyle = "rgba(245, 243, 238, 0.05)";
        ctx.beginPath();
        ctx.moveTo(padL, ty);
        ctx.lineTo(W - padR, ty);
        ctx.stroke();
        ctx.fillText(`${sc}`, padL - (compact ? 6 : 10), ty);
      }

      const activeMenu = list.find((m) => m.id === focusedRef.current) ?? list[0];
      const activePt = activeMenu ? project(activeMenu) : null;

      // Spring-gliding reticle & nearest-neighbor vector tethers
      if (activePt) {
        reticleRef.current.x += (activePt.x - reticleRef.current.x) * (reduced ? 1 : 0.22);
        reticleRef.current.y += (activePt.y - reticleRef.current.y) * (reduced ? 1 : 0.22);

        const rx = reticleRef.current.x;
        const ry = reticleRef.current.y;

        // Luminous neighbor proximity tethers
        const tether = compact ? 72 : 145;
        for (const m of list) {
          if (m.id === activeMenu.id) continue;
          const p = project(m);
          const dist = Math.hypot(p.x - rx, p.y - ry);
          if (dist < tether) {
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(p.x, p.y);
            ctx.strokeStyle = `rgba(245, 243, 238, ${((1 - dist / tether) * 0.28).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Laser orthogonal crosshairs
        ctx.strokeStyle = "rgba(245, 243, 238, 0.24)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, padT);
        ctx.lineTo(rx, H - padB);
        ctx.moveTo(padL, ry);
        ctx.lineTo(W - padR, ry);
        ctx.stroke();

        // Rotating orbital target reticle ring
        const ringR = 19 + (reduced ? 0 : Math.sin(t * 4) * 2);
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(reduced ? 0 : t * 1.1);
        ctx.strokeStyle = "#F5F3EE";
        ctx.lineWidth = 1.4;
        for (let q = 0; q < 4; q++) {
          ctx.beginPath();
          ctx.arc(0, 0, ringR, q * (Math.PI / 2) + 0.18, q * (Math.PI / 2) + Math.PI / 2 - 0.18);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw luminous orbital harmonic nodes (ZERO clunky solid rectangles!)
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const pt = project(m);
        const bobY = reduced ? 0 : Math.sin(t * 2 + i * 0.7) * 1.6;
        const col = CATEGORY_HEX[m.category] ?? "#F5F3EE";
        const isActive = activeMenu?.id === m.id;
        const r = isActive ? 7.5 : (4.5 + ((m.total_benefit_score - 12) / 24) * 3.5) * (compact ? 0.8 : 1);

        // Soft radial luminous aura
        const aura = ctx.createRadialGradient(pt.x, pt.y + bobY, 0, pt.x, pt.y + bobY, r * 2.8);
        aura.addColorStop(0, isActive ? "rgba(255,255,255,0.55)" : `${col}66`);
        aura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y + bobY, r * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Crisp glowing ring silhouette
        ctx.beginPath();
        ctx.arc(pt.x, pt.y + bobY, r, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? "#F5F3EE" : "#0E0F0E";
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = isActive ? 2.5 : 1.75;
        ctx.stroke();
      }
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
    // project() is derived from the same sizes listed here
  }, [bounds, reduced, W, H, compact, visibleRef]);

  useEffect(() => {
    if (reduced) drawRef.current?.();
  }, [reduced, menus, focusedId]);

  const tapStartRef = useRef<{ x: number; y: number; t: number } | null>(null);

  const pickAt = (clientX: number, clientY: number, generous: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    const my = ((clientY - rect.top) / Math.max(1, rect.height)) * H;

    let bestId: string | null = null;
    let bestD = generous ? 92 : compact ? 58 : 75;
    for (const m of menus) {
      const p = project(m);
      const d = Math.hypot(p.x - mx, p.y - my);
      if (d < bestD) {
        bestD = d;
        bestId = m.id;
      }
    }
    if (bestId && bestId !== focusedId) {
      playTick(2);
      onFocus(bestId);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") {
          pickAt(e.clientX, e.clientY, false);
          return;
        }
        tapStartRef.current = { x: e.clientX, y: e.clientY, t: Date.now() };
      }}
      onPointerUp={(e) => {
        if (e.pointerType === "mouse" || !tapStartRef.current) return;
        const start = tapStartRef.current;
        tapStartRef.current = null;
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 16 && Date.now() - start.t < 650) {
          pickAt(e.clientX, e.clientY, true);
        }
      }}
      onPointerCancel={() => {
        tapStartRef.current = null;
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        pickAt(e.clientX, e.clientY, false);
      }}
      role="img"
      aria-label="Interactive 60fps gravity topography density field"
      style={{ aspectRatio: `${W} / ${H}` }}
      className="block w-full cursor-crosshair touch-pan-y select-none"
    />
  );
}

/* ============================================================================
 * LENS 3: 60FPS POLAR BOTANICAL SPECTRUM ASTROLABE (ZERO RECTANGLE HEATMAP!)
 * - Replaces the Excel-style rectangle grid with a rotating horology degree ring,
 *   7 overlapping smooth Catmull-Rom organic polar blooms, spring-morphing spokes,
 *   and 24 luminous particles orbiting along the live organic spline perimeter!
 * ============================================================================ */
function SpectrumAstrolabeCanvas({
  rows,
  pillars,
  activeCategory,
  activePillar,
  onSelectPillar,
}: {
  rows: Array<{ category: string; count: number; avgs: number[] }>;
  pillars: BenefitPillar[];
  activeCategory: string;
  activePillar: BenefitPillarKey;
  onSelectPillar: (pillar: BenefitPillarKey) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  const activeRow = useMemo(
    () => rows.find((r) => r.category === activeCategory) ?? rows[0],
    [rows, activeCategory]
  );

  // Smooth spring-interpolated 8-axis radii so switching categories morphs organically!
  const currentRadiiRef = useRef<number[]>(activeRow ? [...activeRow.avgs] : [3, 3, 3, 3, 3, 3, 3, 3]);
  const targetRadiiRef = useRef<number[]>(activeRow ? [...activeRow.avgs] : [3, 3, 3, 3, 3, 3, 3, 3]);
  targetRadiiRef.current = activeRow ? activeRow.avgs : [3, 3, 3, 3, 3, 3, 3, 3];

  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const activeCatRef = useRef(activeCategory);
  activeCatRef.current = activeCategory;
  const activePillarRef = useRef(activePillar);
  activePillarRef.current = activePillar;
  const drawRef = useRef<(() => void) | null>(null);

  const { width: W, compact, visibleRef } = useCanvasStage(canvasRef, 740, 600);
  const maxR = compact ? compactPolarRadius(W) : 186;
  const H = compact ? (maxR + 42) * 2 : 540;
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
      const n = pillars.length;

      // Lerp current bloom radii smoothly toward target category averages
      const cur = currentRadiiRef.current;
      const tgt = targetRadiiRef.current;
      for (let i = 0; i < n; i++) {
        cur[i] += ((tgt[i] ?? 0) - (cur[i] ?? 0)) * (reduced ? 1 : 0.14);
      }

      // 1. Rotating horology calibrated 72-tick outer observatory ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(reduced ? 0 : t * 0.06);
      for (let k = 0; k < 72; k++) {
        const a = (Math.PI * 2 * k) / 72;
        const major = k % 9 === 0;
        const r1 = maxR + (compact ? 4 : 12);
        const r2 = r1 + (compact ? (major ? 6 : 3) : major ? 10 : 4);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.strokeStyle = major ? "rgba(245,243,238,0.34)" : "rgba(245,243,238,0.1)";
        ctx.lineWidth = major ? 1.4 : 0.9;
        ctx.stroke();
      }
      ctx.restore();

      // 2. Concentric calibrated score rings (1..5)
      for (let lv = 1; lv <= 5; lv++) {
        const rr = (lv / 5) * maxR;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = lv === 5 ? "rgba(245,243,238,0.16)" : "rgba(245,243,238,0.065)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3. Radial calibration spokes + interactive outer pillar labels
      const activePIdx = pillars.findIndex((p) => p.key === activePillarRef.current);
      ctx.font = '700 11.5px "Allo", ui-sans-serif, system-ui, sans-serif';
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        const isSel = i === activePIdx;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * (maxR + (compact ? 4 : 10)), cy + Math.sin(a) * (maxR + (compact ? 4 : 10)));
        ctx.strokeStyle = isSel ? PILLAR_HEX[i % PILLAR_HEX.length] : "rgba(245,243,238,0.09)";
        ctx.lineWidth = isSel ? 1.8 : 1;
        ctx.stroke();

        ctx.fillStyle = isSel ? "#F5F3EE" : "rgba(245,243,238,0.62)";
        drawPolarLabel(ctx, PILLAR_COMPACT[pillars[i].key], a, cx, cy, maxR, compact, {
          x: 46,
          y: 36,
        });
      }

      // 4. Ghosted secondary category harmonic splines for depth context
      for (const row of rowsRef.current) {
        if (row.category === activeCatRef.current) continue;
        const col = CATEGORY_HEX[row.category] ?? "#F5F3EE";
        const pts = row.avgs.map((val, i) => {
          const a = (Math.PI * 2 * i) / n - Math.PI / 2;
          const rr = (val / 5) * maxR;
          return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr };
        });
        drawClosedSpline(ctx, pts);
        ctx.strokeStyle = `${col}33`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 5. Primary active category smooth harmonic bloom (breathing + glowing gradient)
      const activeCol = CATEGORY_HEX[activeCatRef.current] ?? "#20B480";
      const activePts = cur.map((val, i) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        const breathe = reduced ? 0 : Math.sin(t * 2.2 + i * 0.9) * 3.5;
        const rr = Math.max(14, (val / 5) * maxR + breathe);
        return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr };
      });

      const bloomGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR);
      bloomGrad.addColorStop(0, `${activeCol}55`);
      bloomGrad.addColorStop(0.65, `${activeCol}28`);
      bloomGrad.addColorStop(1, `${activeCol}0A`);

      drawClosedSpline(ctx, activePts);
      ctx.fillStyle = bloomGrad;
      ctx.fill();
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Secondary inner harmonic resonance contour
      const innerPts = cur.map((val, i) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        const breathe = reduced ? 0 : Math.cos(t * 1.8 + i * 1.1) * 3;
        const rr = Math.max(10, (val / 5) * maxR * 0.62 + breathe);
        return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr };
      });
      drawClosedSpline(ctx, innerPts);
      ctx.strokeStyle = "rgba(245, 243, 238, 0.24)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // 6. Luminous particles continuously orbiting along the smooth organic spline perimeter
      if (!reduced) {
        const count = 20;
        for (let k = 0; k < count; k++) {
          const u = (t * 0.08 + k / count) % 1;
          const pt = sampleClosedSpline(activePts, u);
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 7);
          g.addColorStop(0, "#FFFFFF");
          g.addColorStop(0.45, activeCol);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. Highlighted spoke node beacon on the active benefit pillar
      if (activePIdx >= 0 && activePts[activePIdx]) {
        const bp = activePts[activePIdx];
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#F5F3EE";
        ctx.fill();
        ctx.strokeStyle = activeCol;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Center astrolabe core ring
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#090A09";
      ctx.fill();
      ctx.strokeStyle = "rgba(245,243,238,0.45)";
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
  }, [reduced, activeCategory, activePillar, rows]);

  const tapStartRef = useRef<{ x: number; y: number; t: number } | null>(null);

  const pickAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    const my = ((clientY - rect.top) / Math.max(1, rect.height)) * H;
    const dist = Math.hypot(mx - cx, my - cy);
    if (dist < 14) return;

    let angle = Math.atan2(my - cy, mx - cx) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    const sector = Math.round((angle / (Math.PI * 2)) * pillars.length) % pillars.length;
    const picked = pillars[sector]?.key;
    if (picked && picked !== activePillar) {
      playTick(sector % 6);
      onSelectPillar(picked);
    }
  };

  return (
    <div className="atlas-coord-grid relative overflow-hidden rounded-[24px] bg-[#101110] px-2 py-3.5 sm:rounded-[28px] sm:p-4">
      <div className="flex items-center justify-between gap-3 px-3 pb-1.5 text-xs text-[#F5F3EE]/60 sm:px-2 sm:pb-1">
        <span>
          <span className="pointer-coarse:hidden">Sweep around the astrolabe to inspect each benefit axis</span>
          <span className="hidden pointer-coarse:inline">Tap an axis</span>
        </span>
        <span className="text-right font-bold text-[#F5F3EE]/75">{activeCategory}</span>
      </div>
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") {
            pickAt(e.clientX, e.clientY);
            return;
          }
          tapStartRef.current = { x: e.clientX, y: e.clientY, t: Date.now() };
        }}
        onPointerUp={(e) => {
          if (e.pointerType === "mouse" || !tapStartRef.current) return;
          const start = tapStartRef.current;
          tapStartRef.current = null;
          if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 16 && Date.now() - start.t < 650) {
            pickAt(e.clientX, e.clientY);
          }
        }}
        onPointerCancel={() => {
          tapStartRef.current = null;
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          pickAt(e.clientX, e.clientY);
        }}
        role="img"
        aria-label="Interactive 60fps polar botanical spectrum astrolabe"
        style={{ aspectRatio: `${W} / ${H}` }}
        className="block w-full cursor-pointer touch-pan-y select-none"
      />
    </div>
  );
}

/* ============================================================================
 * LENS 4: 60FPS FLOWING BOTANICAL LINEAGE RIVER (Luminous Cubic-Bézier Streams)
 * ============================================================================ */
function LineageRiverCanvas({
  ingredients,
  pillars,
  strengthMap,
  activeIngredient,
}: {
  ingredients: IngredientStat[];
  pillars: BenefitPillar[];
  strengthMap: Map<string, Record<BenefitPillarKey, number>>;
  activeIngredient: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const { visibleRef } = useCanvasStage(canvasRef, 440, 0);
  const activeRef = useRef(activeIngredient);
  activeRef.current = activeIngredient;
  const drawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 440;
    const H = 416;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let t = 0;

    const cubicPt = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      x3: number,
      y3: number,
      u: number
    ) => {
      const m = 1 - u;
      return {
        x: m * m * m * x0 + 3 * m * m * u * x1 + 3 * m * u * u * x2 + u * u * u * x3,
        y: m * m * m * y0 + 3 * m * m * u * y1 + 3 * m * u * u * y2 + u * u * u * y3,
      };
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const focusName = activeRef.current;

      ingredients.forEach((ing, iIdx) => {
        const y1 = 20 + iIdx * 42;
        const isFocused = ing.name === focusName;
        const scores = strengthMap.get(ing.name);

        pillars.forEach((p, pIdx) => {
          const strength = scores?.[p.key] ?? 0;
          if (strength < 2.2) return;
          const y2 = 28 + pIdx * 51;
          const col = PILLAR_HEX[pIdx % PILLAR_HEX.length];

          ctx.beginPath();
          ctx.moveTo(0, y1);
          ctx.bezierCurveTo(170, y1, 270, y2, W, y2);
          ctx.strokeStyle = isFocused ? col : "rgba(245, 243, 238, 0.055)";
          ctx.globalAlpha = isFocused ? 0.55 : 1;
          ctx.lineWidth = isFocused ? Math.max(2, (strength - 1.5) * 2.4) : 0.9;
          ctx.stroke();

          // Luminous river droplets streaming along focused Bézier currents
          if (isFocused && !reduced) {
            const count = Math.max(2, Math.round(strength * 1.4));
            const speed = 0.22 + strength * 0.05;
            for (let k = 0; k < count; k++) {
              const u = (t * speed + k / count + pIdx * 0.13) % 1;
              const pt = cubicPt(0, y1, 170, y1, 270, y2, W, y2, u);
              const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 8);
              g.addColorStop(0, "#FFFFFF");
              g.addColorStop(0.45, col);
              g.addColorStop(1, "rgba(0,0,0,0)");
              ctx.globalAlpha = 1;
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        });
      });
      ctx.globalAlpha = 1;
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
  }, [ingredients, pillars, strengthMap, reduced, visibleRef]);

  useEffect(() => {
    if (reduced) drawRef.current?.();
  }, [reduced, activeIngredient]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Animated botanical river flow from ${activeIngredient}`}
      className="block h-[416px] w-full"
    />
  );
}

/* ============================================================================
 * MAIN COMPONENT: AWWWARDS BOTANICAL OBSERVATORY ATLAS
 * ============================================================================ */
export function BotanicalAtlas({
  dataset,
  onOpenDetail,
  onFilterIngredient,
  onFilterCategoryPillar,
}: BotanicalAtlasProps) {
  const reduced = usePrefersReducedMotion();
  const [lens, setLens] = useState<AtlasLens>("constellation");

  // Lens 1: Constellation state
  const [constellationFocus, setConstellationFocus] = useState<{
    id: string;
    kind: "ingredient" | "pillar";
  }>({
    id: dataset.top_ingredients[0]?.name ?? "Organic spinach",
    kind: "ingredient",
  });

  // Lens 2: Gravity Field state
  const [densityCategory, setDensityCategory] = useState<string>("all");
  const plottedMenus = useMemo(
    () =>
      dataset.menus.filter(
        (m) =>
          m.calories_250ml !== null &&
          (densityCategory === "all" || m.category === densityCategory)
      ),
    [dataset.menus, densityCategory]
  );
  const [focusedDensityId, setFocusedDensityId] = useState<string>(
    dataset.menus.find((m) => m.id === "asian-green")?.id ??
      dataset.menus.find((m) => m.calories_250ml !== null)?.id ??
      ""
  );

  // Lens 3: Polar Astrolabe Spectrum Bloom state
  const [spectrumCat, setSpectrumCat] = useState<string>(
    dataset.categories[0] ?? "Cold-Pressed Juice"
  );
  const [spectrumPillar, setSpectrumPillar] = useState<BenefitPillarKey>(
    dataset.benefit_pillars[0]?.key ?? "Immunity & antioxidants"
  );

  // Lens 4: Lineage River state
  const [lineageIngredient, setLineageIngredient] = useState<string>(
    dataset.top_ingredients[0]?.name ?? ""
  );

  const menuById = useMemo(
    () => new Map(dataset.menus.map((m) => [m.id, m])),
    [dataset.menus]
  );

  // Empirical per-ingredient average score (0..5) across all 8 benefit pillars
  const strengthMap = useMemo(() => {
    const map = new Map<string, Record<BenefitPillarKey, number>>();
    for (const ing of dataset.top_ingredients) {
      const bucket = ing.menu_ids
        .map((id) => menuById.get(id))
        .filter((m): m is RejuveMenu => Boolean(m));
      const rec = {} as Record<BenefitPillarKey, number>;
      for (const p of dataset.benefit_pillars) {
        rec[p.key] =
          bucket.length > 0
            ? bucket.reduce((acc, m) => acc + (m.benefit_scores[p.key] ?? 0), 0) / bucket.length
            : 0;
      }
      map.set(ing.name, rec);
    }
    return map;
  }, [dataset.top_ingredients, dataset.benefit_pillars, menuById]);

  // Lens 1 telemetry calculation
  const constellationData = useMemo(() => {
    if (constellationFocus.kind === "ingredient") {
      const stat =
        dataset.top_ingredients.find((i) => i.name === constellationFocus.id) ??
        dataset.top_ingredients[0];
      const scores = stat ? strengthMap.get(stat.name) : undefined;
      const matches = (stat?.menu_ids ?? [])
        .map((id) => menuById.get(id))
        .filter((m): m is RejuveMenu => Boolean(m))
        .sort(
          (a, b) =>
            Number(Boolean(b.image)) - Number(Boolean(a.image)) ||
            b.total_benefit_score - a.total_benefit_score
        );
      return {
        title: stat?.name ?? "",
        subtitle: "Natural botanical",
        count: stat?.menu_count ?? matches.length,
        sharePct: Math.round(((stat?.menu_count ?? 0) / dataset.menus.length) * 100),
        pillarScores: dataset.benefit_pillars.map((p) => ({
          key: p.key,
          score: scores?.[p.key] ?? 0,
        })),
        matches: matches.slice(0, 4),
        actionLabel: stat ? `Filter shopcase by ${stat.name}` : null,
        onAction: stat ? () => onFilterIngredient(stat.name) : undefined,
      };
    } else {
      const pillarKey = constellationFocus.id as BenefitPillarKey;
      const matches = dataset.menus
        .filter((m) => (m.benefit_scores[pillarKey] ?? 0) >= 4)
        .sort(
          (a, b) =>
            (b.benefit_scores[pillarKey] ?? 0) - (a.benefit_scores[pillarKey] ?? 0) ||
            Number(Boolean(b.image)) - Number(Boolean(a.image)) ||
            b.total_benefit_score - a.total_benefit_score
        );
      const topIngsForPillar = dataset.top_ingredients
        .slice(0, 14)
        .map((ing) => ({
          key: ing.name,
          score: strengthMap.get(ing.name)?.[pillarKey] ?? 0,
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 6);

      return {
        title: PILLAR_COMPACT[pillarKey] ?? pillarKey,
        subtitle: "Health benefit pillar (4+ rated)",
        count: matches.length,
        sharePct: Math.round((matches.length / dataset.menus.length) * 100),
        pillarScores: topIngsForPillar.map((x) => ({
          key: x.key,
          score: x.score,
        })),
        matches: matches.slice(0, 4),
        actionLabel: `Filter shopcase by ${PILLAR_COMPACT[pillarKey]} 4+`,
        onAction: () => onFilterCategoryPillar("all", pillarKey),
      };
    }
  }, [constellationFocus, dataset, menuById, strengthMap, onFilterIngredient, onFilterCategoryPillar]);

  // Lens 2 active bottle
  const densityMenu = useMemo(() => {
    const found = plottedMenus.find((m) => m.id === focusedDensityId);
    return found ?? plottedMenus[0] ?? null;
  }, [plottedMenus, focusedDensityId]);

  const densityBounds = useMemo(() => {
    const cals = dataset.menus
      .map((m) => m.calories_250ml)
      .filter((v): v is number => v !== null);
    return {
      minCal: Math.max(0, Math.floor((Math.min(...cals, 40) - 20) / 20) * 20),
      maxCal: Math.ceil((Math.max(...cals, 360) + 20) / 20) * 20,
      minScore: 10,
      maxScore: 36,
    };
  }, [dataset.menus]);

  // Lens 3 Polar Astrolabe data
  const spectrumRows = useMemo(() => {
    return dataset.categories.map((cat) => {
      const list = dataset.menus.filter((m) => m.category === cat);
      const avgs = dataset.benefit_pillars.map((p) =>
        list.length > 0
          ? list.reduce((acc, m) => acc + (m.benefit_scores[p.key] ?? 0), 0) / list.length
          : 0
      );
      return { category: cat, count: list.length, avgs, menus: list };
    });
  }, [dataset]);

  const activeSpectrumSummary = useMemo(() => {
    const row = spectrumRows.find((r) => r.category === spectrumCat) ?? spectrumRows[0];
    const pIdx = Math.max(
      0,
      dataset.benefit_pillars.findIndex((p) => p.key === spectrumPillar)
    );
    const avg = row?.avgs[pIdx] ?? 0;
    const champ = [...(row?.menus ?? [])].sort(
      (a, b) =>
        (b.benefit_scores[spectrumPillar] ?? 0) - (a.benefit_scores[spectrumPillar] ?? 0) ||
        Number(Boolean(b.image)) - Number(Boolean(a.image)) ||
        b.total_benefit_score - a.total_benefit_score
    )[0];
    return {
      category: row?.category ?? spectrumCat,
      count: row?.count ?? 0,
      pillar: spectrumPillar,
      avg,
      champ: champ ?? null,
    };
  }, [spectrumRows, spectrumCat, spectrumPillar, dataset.benefit_pillars]);

  // Lens 4 Lineage River data
  const lineageTop = useMemo(() => dataset.top_ingredients.slice(0, 10), [dataset.top_ingredients]);
  const activeLineageStat = useMemo(
    () => lineageTop.find((i) => i.name === lineageIngredient) ?? lineageTop[0],
    [lineageTop, lineageIngredient]
  );
  const lineageBottles = useMemo(() => {
    if (!activeLineageStat) return [];
    return activeLineageStat.menu_ids
      .map((id) => menuById.get(id))
      .filter((m): m is RejuveMenu => Boolean(m))
      .sort(
        (a, b) =>
          Number(Boolean(b.image)) - Number(Boolean(a.image)) ||
          b.total_benefit_score - a.total_benefit_score
      )
      .slice(0, 6);
  }, [activeLineageStat, menuById]);

  return (
    <section
      id="atlas"
      aria-label="Botanical observatory atlas"
      className="obsidian-chapter relative overflow-hidden bg-[#090A09] py-20 text-[#F5F3EE] rail:scroll-mt-6 bar:scroll-mt-[calc(64px_+_var(--safe-t))] bar:pt-12 sm:py-28"
    >
      <div className="mx-auto grid max-w-[1380px] grid-cols-[minmax(0,1fr)] gap-7 px-5 sm:gap-10 sm:px-10 rail:px-18">
        {/* Monumental Observatory Header + 4-Lens Architectural Switcher */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="grid gap-2">
            <h2 className="allo-display text-[clamp(32px,5.8vw,84px)] leading-[0.92] font-black tracking-[-0.045em] text-[#F5F3EE]">
              Botanical{" "}
              <span className="font-normal italic text-[#F5F3EE]/52">atlas</span>
            </h2>
            <p className="hidden max-w-[46ch] text-sm text-[#F5F3EE]/62 sm:block">
              {dataset.menus.length} verified formulas mapped across{" "}
              {dataset.metadata.unique_ingredients_tracked} natural ingredients and 8 benefit pillars.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Atlas observatory lenses"
            className="grid grid-cols-2 items-center gap-1 rounded-[26px] bg-[#141514] p-1 max-sm:w-full sm:inline-flex sm:flex-wrap sm:rounded-pill"
          >
            {LENSES.map((item) => {
              const isActive = lens === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    playSwitch();
                    setLens(item.id);
                  }}
                  className={cx(
                    "pressable relative inline-flex h-control cursor-pointer items-center gap-2 rounded-pill px-3 text-xs font-bold whitespace-nowrap transition-colors max-sm:justify-center sm:px-4",
                    isActive
                      ? "text-[#090A09]"
                      : "text-[#F5F3EE]/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="atlas-lens-pill"
                      transition={reduced ? { duration: 0 } : UI_SPRING}
                      className="absolute inset-0 rounded-pill bg-[#F5F3EE]"
                    />
                  )}
                  <Icon aria-hidden="true" className="relative h-3.5 w-3.5" strokeWidth={1.85} />
                  <span className="relative">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ============================================================
         * LENS 1: LIVING SYNAPTIC ORBITAL CONSTELLATION
         * ============================================================ */}
        {lens === "constellation" && (
          <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <ObsidianConstellationCanvas
              ingredients={dataset.top_ingredients}
              pillars={dataset.benefit_pillars}
              strengthMap={strengthMap}
              selectedId={constellationFocus.id}
              onSelect={(id, kind) => setConstellationFocus({ id, kind })}
            />

            <div className="flex flex-col justify-between gap-6 rounded-[28px] bg-[#121312] p-5 sm:p-7">
              <div className="grid gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#F5F3EE]/50">
                      {constellationData.subtitle}
                    </div>
                    <h3 className="allo-display mt-1 text-[clamp(26px,3vw,36px)] sm:truncate leading-tight font-black tracking-[-0.03em] text-[#F5F3EE]">
                      {constellationData.title}
                    </h3>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[42px] leading-none font-black tracking-[-0.04em] text-[#F5F3EE]">
                      {constellationData.count}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#F5F3EE]/50">
                      {constellationData.sharePct}% of menu
                    </div>
                  </div>
                </div>

                <div className="grid gap-2">
                  {constellationData.pillarScores.slice(0, 6).map((item, idx) => (
                    <div
                      key={item.key}
                      className="grid grid-cols-[100px_minmax(0,1fr)_24px] sm:grid-cols-[118px_minmax(0,1fr)_32px] items-center gap-3 text-xs"
                    >
                      <span className="truncate font-semibold text-[#F5F3EE]/78">
                        {PILLAR_COMPACT[item.key as BenefitPillarKey] ?? item.key}
                      </span>
                      <span
                        aria-hidden="true"
                        className="relative block h-1.5 w-full overflow-hidden rounded-pill bg-white/10"
                      >
                        <motion.span
                          initial={false}
                          animate={{ width: `${Math.min(100, (item.score / 5) * 100)}%` }}
                          transition={{ duration: 0.35, ease: EASE_OUT }}
                          className="absolute inset-y-0 left-0 rounded-pill"
                          style={{ background: PILLAR_HEX[idx % PILLAR_HEX.length] }}
                        />
                      </span>
                      <span className="text-right font-bold text-[#F5F3EE]/60">
                        {item.score.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid gap-2.5 pt-2">
                  <div className="text-xs font-semibold text-[#F5F3EE]/50">
                    Top verified formulas
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {constellationData.matches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onOpenDetail(m)}
                        className="pressable group flex min-w-0 cursor-pointer items-center gap-2.5 rounded-[16px] bg-[#191B19] p-2.5 text-left transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#232623]"
                      >
                        {m.image ? (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/[0.06] p-1">
                            <img
                              src={m.image.local_path}
                              alt=""
                              width={80}
                              height={80}
                              className="bottle-cutout h-full w-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/10 text-xs font-black text-[#F5F3EE]/60">
                            {m.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[#F5F3EE]">{m.name}</div>
                          <div className="truncate text-xs text-[#F5F3EE]/55">
                            {m.total_benefit_score}/40
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {constellationData.actionLabel && constellationData.onAction && (
                <button
                  type="button"
                  onClick={constellationData.onAction}
                  className="pressable inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-pill bg-[#F5F3EE] px-5 text-xs font-bold text-[#090A09] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white"
                >
                  <span className="truncate">{constellationData.actionLabel}</span>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
         * LENS 2: 60FPS GRAVITY FIELD & ISO-CONTOUR TOPOGRAPHY
         * ============================================================ */}
        {lens === "density" && (
          <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <div className="atlas-coord-grid flex min-w-0 flex-col gap-4 rounded-[28px] bg-[#101110] p-3 sm:p-6">
              <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="scroll-strip items-center gap-1.5 max-sm:-mx-3 max-sm:px-3 max-sm:pr-10 max-sm:scroll-fade-x sm:flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDensityCategory("all")}
                    className={cx(
                      "pressable h-control-sm shrink-0 cursor-pointer whitespace-nowrap rounded-pill px-3.5 text-xs font-bold transition-colors",
                      densityCategory === "all"
                        ? "bg-[#F5F3EE] text-[#090A09]"
                        : "bg-white/10 text-[#F5F3EE]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
                    )}
                  >
                    All ({dataset.menus.filter((m) => m.calories_250ml !== null).length})
                  </button>
                  {dataset.categories.map((cat) => {
                    const count = dataset.menus.filter(
                      (m) => m.category === cat && m.calories_250ml !== null
                    ).length;
                    if (count === 0) return null;
                    const active = densityCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setDensityCategory(active ? "all" : cat)}
                        className={cx(
                          "pressable h-control-sm shrink-0 cursor-pointer whitespace-nowrap rounded-pill px-3 text-xs font-bold transition-colors",
                          active
                            ? "bg-[#F5F3EE] text-[#090A09]"
                            : "bg-white/10 text-[#F5F3EE]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
                        )}
                      >
                        {CATEGORY_SHORT[cat] ?? cat}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-semibold text-[#F5F3EE]/65 max-sm:hidden">
                  Magnetic reticle locks nearest formula
                </span>
              </div>

              <DensityGravityCanvas
                menus={plottedMenus}
                bounds={densityBounds}
                focusedId={densityMenu?.id ?? ""}
                onFocus={(id) => setFocusedDensityId(id)}
              />
            </div>

            {densityMenu && (
              <div
                style={
                  {
                    "--text": "#111211",
                    "--text-muted": "#625F58",
                    "--border": "rgba(17, 18, 17, 0.14)",
                    "--surface": "#F5F3EE",
                    "--surface-sunken": "#ECE7DD",
                    "--chart-grid": "rgba(17, 18, 17, 0.14)",
                    "--chart-axis": "rgba(17, 18, 17, 0.24)",
                  } as CSSProperties
                }
                className="flex flex-col justify-between gap-5 rounded-[28px] bg-[#F5F3EE] p-5 text-[#111211] sm:p-7"
              >
                <div className="grid gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#111211]/55">
                        {densityMenu.category}
                      </span>
                      <h3 className="allo-display text-2xl leading-tight font-black tracking-tight text-[#111211] sm:truncate">
                        {densityMenu.name}
                      </h3>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-2xl font-black text-[#111211]">
                        {densityMenu.calories_250ml}
                        <span className="text-xs font-semibold text-[#111211]/55"> kcal</span>
                      </div>
                      <div className="text-xs font-bold text-[#111211]/55">
                        {densityMenu.total_benefit_score} / 40 index
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2 sm:gap-3 sm:rounded-[22px] sm:bg-[#ECE7DD] sm:p-4">
                    <div className="mx-auto flex aspect-square items-center justify-center max-sm:h-32">
                      <AnimatePresence mode="wait" initial={false}>
                        {densityMenu.image ? (
                          <motion.img
                            key={densityMenu.id}
                            src={densityMenu.image.local_path}
                            alt={densityMenu.name}
                            width={400}
                            height={400}
                            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                            transition={{ duration: 0.2, ease: EASE_OUT }}
                            className="bottle-cutout h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-3xl font-black text-[#111211]/25">
                            {densityMenu.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="min-w-0">
                      <MorphingRadar
                        pillars={dataset.benefit_pillars}
                        series={[
                          {
                            menu: densityMenu,
                            color: PILLAR_COLOR[densityMenu.top_benefit] ?? "#2A78D6",
                          },
                        ]}
                        size={230}
                        ariaLabel={`${densityMenu.name} benefit radar`}
                      />
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#111211]/75">
                    {densityMenu.benefit_summary}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(densityMenu)}
                    className="pressable inline-flex h-control flex-1 cursor-pointer items-center justify-center rounded-pill bg-[#E6E0D4] px-4 text-xs font-bold text-[#111211]"
                  >
                    Quick peek
                  </button>
                  <Link
                    href={`/drink/${densityMenu.id}`}
                    className="pressable inline-flex h-control flex-1 items-center justify-center gap-1.5 rounded-pill bg-[#111211] px-4 text-xs font-bold text-[#F5F3EE]"
                  >
                    <span>Open dossier</span>
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
         * LENS 3: 60FPS POLAR SPECTRUM BLOOM ASTROLABE (ZERO RECTANGLES!)
         * ============================================================ */}
        {lens === "spectrum" && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
            {/* Sleek borderless category selector strip */}
            <div className="scroll-strip items-center gap-2 max-sm:-mx-5 max-sm:px-5 max-sm:pr-10 max-sm:scroll-fade-x sm:flex-wrap">
              {spectrumRows.map((row) => {
                const isSelected = spectrumCat === row.category;
                const col = CATEGORY_HEX[row.category] ?? "#F5F3EE";
                return (
                  <button
                    key={row.category}
                    type="button"
                    onClick={() => {
                      playSwitch();
                      setSpectrumCat(row.category);
                    }}
                    style={isSelected ? { backgroundColor: col, color: "#090A09" } : undefined}
                    className={cx(
                      "pressable inline-flex h-row shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-pill px-4 text-xs font-extrabold transition-colors",
                      !isSelected &&
                        "bg-[#151615] text-[#F5F3EE]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#1F211F] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]"
                    )}
                  >
                    <span>{CATEGORY_SHORT[row.category] ?? row.category}</span>
                    <span className="opacity-65">{row.count}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
              <SpectrumAstrolabeCanvas
                rows={spectrumRows}
                pillars={dataset.benefit_pillars}
                activeCategory={spectrumCat}
                activePillar={spectrumPillar}
                onSelectPillar={(p) => setSpectrumPillar(p)}
              />

              {/* Right: Live Category Champion Specimen Plate */}
              <div className="flex flex-col justify-between gap-6 rounded-[28px] bg-[#F5F3EE] p-5 text-[#111211] sm:p-7">
                <div className="grid gap-5">
                  <div>
                    <div className="text-xs font-semibold text-[#111211]/55">
                      {activeSpectrumSummary.category} / {PILLAR_COMPACT[activeSpectrumSummary.pillar]}
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="allo-display text-[56px] leading-none font-black tracking-[-0.045em] text-[#111211]">
                        {activeSpectrumSummary.avg.toFixed(1)}
                      </span>
                      <span className="text-sm font-bold text-[#111211]/55">
                        / 5.0 across {activeSpectrumSummary.count}
                      </span>
                    </div>
                  </div>

                  {activeSpectrumSummary.champ && (
                    <div className="flex items-center gap-4 border-t border-[#111211]/10 pt-4 sm:rounded-[22px] sm:border-0 sm:bg-[#ECE7DD] sm:p-4">
                      {activeSpectrumSummary.champ.image ? (
                        <img
                          src={activeSpectrumSummary.champ.image.local_path}
                          alt={activeSpectrumSummary.champ.name}
                          width={160}
                          height={160}
                          className="bottle-cutout h-28 w-24 shrink-0 object-contain"
                        />
                      ) : (
                        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[16px] bg-[#111211]/10 text-xl font-black text-[#111211]/45">
                          {activeSpectrumSummary.champ.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#111211]/55">
                          Axis champion
                        </div>
                        <div className="text-lg leading-tight font-black sm:truncate sm:text-xl tracking-tight text-[#111211]">
                          {activeSpectrumSummary.champ.name}
                        </div>
                        <div className="mt-0.5 text-xs font-bold italic text-[#111211]/65">
                          {PILLAR_COMPACT[activeSpectrumSummary.pillar]}{" "}
                          {activeSpectrumSummary.champ.benefit_scores[activeSpectrumSummary.pillar]}/5
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {activeSpectrumSummary.champ && (
                    <button
                      type="button"
                      onClick={() => onOpenDetail(activeSpectrumSummary.champ!)}
                      className="pressable inline-flex h-control flex-1 cursor-pointer items-center justify-center rounded-pill bg-[#E6E0D4] px-4 text-xs font-bold text-[#111211]"
                    >
                      Inspect champion
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onFilterCategoryPillar(
                        activeSpectrumSummary.category,
                        activeSpectrumSummary.pillar
                      )
                    }
                    className="pressable inline-flex h-control flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-pill bg-[#111211] px-4 text-xs font-bold text-[#F5F3EE]"
                  >
                    <span>Explore group</span>
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
         * LENS 4: 60FPS FLOWING BOTANICAL LINEAGE RIVER
         * ============================================================ */}
        {lens === "lineage" && activeLineageStat && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 rounded-[28px] bg-[#101110] p-4 sm:p-8">
            <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 lg:grid-cols-[220px_minmax(0,1fr)_220px]">
              <div className="scroll-strip gap-1.5 max-lg:-mx-4 max-lg:px-4 max-lg:pr-10 max-lg:scroll-fade-x max-lg:sm:-mx-8 max-lg:sm:px-8 max-lg:sm:pr-14 lg:grid">
                {lineageTop.map((ing) => {
                  const active = ing.name === activeLineageStat.name;
                  return (
                    <button
                      key={ing.name}
                      type="button"
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") setLineageIngredient(ing.name);
                      }}
                      onClick={() => setLineageIngredient(ing.name)}
                      className={cx(
                        "pressable flex h-row cursor-pointer items-center justify-between gap-2 max-lg:shrink-0 rounded-pill px-3.5 text-left text-xs font-bold transition-colors",
                        active
                          ? "bg-[#F5F3EE] text-[#090A09]"
                          : "bg-white/[0.05] text-[#F5F3EE]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/12 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]"
                      )}
                    >
                      <span className="truncate">{ing.name}</span>
                      <span className="shrink-0 opacity-65">{ing.menu_count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden lg:block">
                <LineageRiverCanvas
                  ingredients={lineageTop}
                  pillars={dataset.benefit_pillars}
                  strengthMap={strengthMap}
                  activeIngredient={activeLineageStat.name}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1 lg:gap-2">
                {dataset.benefit_pillars.map((p, idx) => {
                  const val = strengthMap.get(activeLineageStat.name)?.[p.key] ?? 0;
                  const hex = PILLAR_HEX[idx % PILLAR_HEX.length];
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => onFilterCategoryPillar("all", p.key)}
                      className="pressable flex min-w-0 cursor-pointer flex-col justify-center gap-2 rounded-[14px] border border-[#F5F3EE]/[0.08] bg-[#F5F3EE]/[0.04] px-3.5 py-2.5 text-left transition-colors lg:h-11 lg:flex-row lg:items-center lg:justify-between lg:border-0 lg:bg-[#F5F3EE]/[0.05] lg:py-0 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#F5F3EE]/[0.12]"
                    >
                      <div className="flex w-full min-w-0 items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-[#F5F3EE]">
                          {PILLAR_COMPACT[p.key]}
                        </span>
                        <span
                          className="shrink-0 text-xs font-black"
                          style={{ color: hex }}
                        >
                          {val.toFixed(1)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-pill bg-[#F5F3EE]/[0.1] lg:hidden">
                        <motion.div
                          initial={false}
                          animate={{ width: `${Math.min(100, (val / 5) * 100)}%` }}
                          transition={reduced ? { duration: 0 } : { duration: 0.42, ease: EASE_OUT }}
                          style={{ backgroundColor: hex }}
                          className="h-full rounded-pill"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {lineageBottles.length > 0 && (
              <div className="grid gap-3 border-t border-[#F5F3EE]/[0.08] pt-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-sm font-bold text-[#F5F3EE]">
                    Pressed with {activeLineageStat.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onFilterIngredient(activeLineageStat.name)}
                    className="pressable inline-flex h-control-sm shrink-0 cursor-pointer items-center gap-1 rounded-pill bg-[#F5F3EE] px-3.5 text-xs font-bold whitespace-nowrap text-[#090A09]"
                  >
                    <span>Filter all</span>
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {lineageBottles.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onOpenDetail(m)}
                      className="pressable flex min-w-0 cursor-pointer items-center gap-3 rounded-[16px] bg-[#181A18] p-2.5 text-left [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#232623]"
                    >
                      {m.image ? (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/[0.06] p-1">
                          <img
                            src={m.image.local_path}
                            alt=""
                            width={80}
                            height={80}
                            className="bottle-cutout h-full w-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/10 text-xs font-black text-[#F5F3EE]/60">
                          {m.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-[#F5F3EE]">{m.name}</div>
                        <div className="truncate text-xs text-[#F5F3EE]/55">{m.category}</div>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-[#F5F3EE]/60">
                        {m.total_benefit_score}/40
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
