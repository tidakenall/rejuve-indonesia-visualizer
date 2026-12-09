"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { RotateCcw } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { PILLAR_COMPACT } from "@/lib/constants";
import type { BenefitPillar, BenefitPillarKey, IngredientStat } from "@/lib/types";

interface IngredientConstellationProps {
  ingredients: IngredientStat[];
  pillars: BenefitPillar[];
  selectedIngredient: string | null;
  onSelectIngredient: (name: string) => void;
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
}

interface SimEdge {
  from: string;
  to: string;
  weight: number;
  colorIndex: number;
}

/* Interactive Grab-and-Drag Spring-Physics Network on <canvas>:
 * - ZERO circular dots: every node is a crisp rounded capsule pill
 * - Grab and flick ANY ingredient or benefit pillar to stretch connected filaments
 * - Sleeps automatically once kinetic energy settles (patterns.md line 339) */
export function IngredientConstellation({
  ingredients,
  pillars,
  selectedIngredient,
  onSelectIngredient,
}: IngredientConstellationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const [resetTick, setResetTick] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const topIngredients = useMemo(() => ingredients.slice(0, 14), [ingredients]);

  const nodesRef = useRef<SimNode[]>([]);
  const edgesRef = useRef<SimEdge[]>([]);
  const dragIdRef = useRef<string | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const hoverIdRef = useRef<string | null>(null);
  const selectedRef = useRef<string | null>(selectedIngredient);
  const wakeRef = useRef<() => void>(() => {});
  selectedRef.current = selectedIngredient;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1040;
    const H = 500;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Seed deterministic orbital layout: 8 pillars on inner ellipse, 14 ingredients on outer ellipse
    const cx = W / 2;
    const cy = H / 2;

    const nodes: SimNode[] = [];
    pillars.forEach((p, i) => {
      const a = (Math.PI * 2 * i) / pillars.length - Math.PI / 2;
      const hx = cx + Math.cos(a) * 168;
      const hy = cy + Math.sin(a) * 116;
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
        w: Math.max(82, label.length * 7.6 + 24),
        h: 28,
        colorIndex: i,
      });
    });

    topIngredients.forEach((ing, i) => {
      const a = (Math.PI * 2 * i) / topIngredients.length - Math.PI / 2 + 0.12;
      const hx = cx + Math.cos(a) * 392;
      const hy = cy + Math.sin(a) * 204;
      const short = ing.name.length > 18 ? `${ing.name.slice(0, 17)}…` : ing.name;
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
        w: Math.max(84, short.length * 6.8 + 22),
        h: 26,
        colorIndex: -1,
      });
    });

    const edges: SimEdge[] = [];
    const pillarIndex = new Map(pillars.map((p, i) => [p.key, i]));
    for (const ing of topIngredients) {
      for (const b of ing.top_benefits.slice(0, 2)) {
        if (b.weight > 0) {
          edges.push({
            from: ing.name,
            to: b.pillar,
            weight: b.weight,
            colorIndex: pillarIndex.get(b.pillar as BenefitPillarKey) ?? 0,
          });
        }
      }
    }

    nodesRef.current = nodes;
    edgesRef.current = edges;

    let raf = 0;
    let running = false;

    const getPalette = () => {
      const cs = getComputedStyle(document.documentElement);
      const charts = [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
        cs.getPropertyValue(`--chart-${n}`).trim()
      );
      return {
        surface: cs.getPropertyValue("--surface").trim(),
        sunken: cs.getPropertyValue("--surface-sunken").trim(),
        border: cs.getPropertyValue("--border").trim(),
        text: cs.getPropertyValue("--text").trim(),
        muted: cs.getPropertyValue("--text-muted").trim(),
        primary: cs.getPropertyValue("--primary").trim(),
        onPrimary: cs.getPropertyValue("--on-primary").trim(),
        charts,
      };
    };

    const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    };

    const render = () => {
      const pal = getPalette();
      const byId = new Map(nodes.map((n) => [n.id, n]));
      const activeId = dragIdRef.current ?? hoverIdRef.current ?? selectedRef.current;

      ctx.clearRect(0, 0, W, H);

      // Draw curved spring filaments
      for (const e of edges) {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b) continue;
        const hot = activeId === a.id || activeId === b.id;
        const dim = Boolean(activeId) && !hot;
        const mx = (a.x + b.x) / 2 + (cy - (a.y + b.y) / 2) * 0.08;
        const my = (a.y + b.y) / 2 + ((a.x + b.x) / 2 - cx) * 0.05;

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.strokeStyle = pal.charts[e.colorIndex % pal.charts.length];
        ctx.globalAlpha = dim ? 0.08 : hot ? 0.78 : 0.28;
        ctx.lineWidth = hot ? 2.4 : 1.25;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;

      // Draw capsule pill nodes (zero circular dots!)
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (const n of nodes) {
        const isDragged = dragIdRef.current === n.id;
        const isSelected = selectedRef.current === n.id || hoverIdRef.current === n.id;
        const isConnected =
          activeId &&
          (activeId === n.id ||
            edges.some(
              (e) => (e.from === activeId && e.to === n.id) || (e.to === activeId && e.from === n.id)
            ));
        const dim = Boolean(activeId) && !isConnected;

        ctx.globalAlpha = dim ? 0.34 : 1;
        const x = n.x - n.w / 2;
        const y = n.y - n.h / 2;

        drawRoundRect(x, y, n.w, n.h, 999);
        if (n.kind === "pillar") {
          ctx.fillStyle = isSelected || isDragged ? pal.primary : pal.surface;
          ctx.fill();
          ctx.strokeStyle = pal.charts[n.colorIndex % pal.charts.length];
          ctx.lineWidth = isSelected || isDragged ? 2 : 1.5;
          ctx.stroke();

          ctx.font = '600 12px "Allo", ui-sans-serif, system-ui, sans-serif';
          ctx.fillStyle = isSelected || isDragged ? pal.onPrimary : pal.text;
          ctx.fillText(n.label, n.x, n.y + 0.5);
        } else {
          ctx.fillStyle = isSelected || isDragged ? pal.primary : pal.sunken;
          ctx.fill();
          ctx.strokeStyle = isSelected || isDragged ? pal.primary : pal.border;
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.font = '500 12px "Allo", ui-sans-serif, system-ui, sans-serif';
          ctx.fillStyle = isSelected || isDragged ? pal.onPrimary : pal.text;
          ctx.fillText(n.label, n.x, n.y + 0.5);
        }
      }

      ctx.globalAlpha = 1;
    };

    const stepPhysics = () => {
      if (reduced) {
        render();
        running = false;
        return;
      }

      const byId = new Map(nodes.map((n) => [n.id, n]));
      let energy = 0;

      // Gentle spring back to home anchor
      for (const n of nodes) {
        if (n.id === dragIdRef.current) continue;
        n.vx += (n.homeX - n.x) * 0.048;
        n.vy += (n.homeY - n.y) * 0.048;
      }

      // Elastic pull along connected edges when a node is dragged
      if (dragIdRef.current) {
        for (const e of edges) {
          const a = byId.get(e.from);
          const b = byId.get(e.to);
          if (!a || !b) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const rest = 220;
          const f = (dist - rest) * 0.008;
          const fx = (dx / dist) * f;
          const fy = (dy / dist) * f;
          if (a.id !== dragIdRef.current) {
            a.vx += fx;
            a.vy += fy;
          }
          if (b.id !== dragIdRef.current) {
            b.vx -= fx;
            b.vy -= fy;
          }
        }
      }

      // Soft node-node collision repulsion so labels stay readable
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minX = (a.w + b.w) * 0.52;
          const minY = (a.h + b.h) * 0.65;
          if (Math.abs(dx) < minX && Math.abs(dy) < minY) {
            const pushX = (dx >= 0 ? 1 : -1) * (minX - Math.abs(dx)) * 0.03;
            const pushY = (dy >= 0 ? 1 : -1) * (minY - Math.abs(dy)) * 0.05;
            if (a.id !== dragIdRef.current) {
              a.vx -= pushX;
              a.vy -= pushY;
            }
            if (b.id !== dragIdRef.current) {
              b.vx += pushX;
              b.vy += pushY;
            }
          }
        }
      }

      // Integrate + damp + clamp inside bounds
      for (const n of nodes) {
        if (n.id === dragIdRef.current) continue;
        n.vx *= 0.84;
        n.vy *= 0.84;
        n.x = Math.max(n.w / 2 + 12, Math.min(W - n.w / 2 - 12, n.x + n.vx));
        n.y = Math.max(n.h / 2 + 12, Math.min(H - n.h / 2 - 12, n.y + n.vy));
        energy += Math.abs(n.vx) + Math.abs(n.vy);
      }

      render();

      if (dragIdRef.current || energy > 0.12) {
        raf = requestAnimationFrame(stepPhysics);
      } else {
        running = false;
      }
    };

    const wake = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(stepPhysics);
      }
    };
    wakeRef.current = wake;

    render();
    return () => cancelAnimationFrame(raf);
  }, [pillars, topIngredients, reduced, resetTick]);

  // Redraw cleanly whenever external selection changes
  useEffect(() => {
    wakeRef.current();
  }, [selectedIngredient, hoveredId]);

  const toCanvasCoords = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 1040,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 500,
    };
  };

  const hitTest = (x: number, y: number): SimNode | null => {
    for (let i = nodesRef.current.length - 1; i >= 0; i--) {
      const n = nodesRef.current[i];
      if (
        x >= n.x - n.w / 2 - 4 &&
        x <= n.x + n.w / 2 + 4 &&
        y >= n.y - n.h / 2 - 4 &&
        y <= n.y + n.h / 2 + 4
      ) {
        return n;
      }
    }
    return null;
  };

  const handleDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e);
    const hit = hitTest(pt.x, pt.y);
    if (!hit) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragIdRef.current = hit.id;
    dragOffsetRef.current = { dx: hit.x - pt.x, dy: hit.y - pt.y };
    if (hit.kind === "ingredient") {
      onSelectIngredient(hit.id);
    }
    wakeRef.current();
  };

  const handleMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e);
    if (dragIdRef.current) {
      const node = nodesRef.current.find((n) => n.id === dragIdRef.current);
      if (node) {
        node.x = Math.max(node.w / 2 + 12, Math.min(1040 - node.w / 2 - 12, pt.x + dragOffsetRef.current.dx));
        node.y = Math.max(node.h / 2 + 12, Math.min(500 - node.h / 2 - 12, pt.y + dragOffsetRef.current.dy));
        node.vx = 0;
        node.vy = 0;
        wakeRef.current();
      }
      return;
    }
    const hit = hitTest(pt.x, pt.y);
    const nextHover = hit?.id ?? null;
    if (nextHover !== hoverIdRef.current) {
      hoverIdRef.current = nextHover;
      setHoveredId(nextHover);
      wakeRef.current();
    }
  };

  const handleUp = () => {
    if (dragIdRef.current) {
      dragIdRef.current = null;
      wakeRef.current();
    }
  };

  return (
    <div className="relative min-w-0 overflow-hidden rounded-field border border-border bg-surface">
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setResetTick((t) => t + 1)}
          className="pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover"
        >
          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Reset layout</span>
        </button>
      </div>

      <div className="min-w-0 overflow-x-auto">
        <canvas
          ref={canvasRef}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          onPointerLeave={() => {
            if (!dragIdRef.current) {
              hoverIdRef.current = null;
              setHoveredId(null);
              wakeRef.current();
            }
          }}
          role="img"
          aria-label="Interactive physics network linking natural ingredients to health benefit pillars"
          className="block h-auto w-full min-w-[720px] cursor-grab active:cursor-grabbing"
          style={{ aspectRatio: "1040 / 500" }}
        />
      </div>
    </div>
  );
}
