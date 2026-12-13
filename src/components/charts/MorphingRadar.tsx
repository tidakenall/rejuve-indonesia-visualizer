"use client";

import { useMemo, useState } from "react";
import { useMorphArray } from "@/lib/useMorph";
import { PILLAR_COLOR, PILLAR_COMPACT } from "@/lib/constants";
import type { BenefitPillar, BenefitPillarKey, RejuveMenu } from "@/lib/types";

interface RadarSeries {
  menu: RejuveMenu;
  color: string;
}

interface MorphingRadarProps {
  pillars: BenefitPillar[];
  series: RadarSeries[];
  size?: number;
  ariaLabel: string;
}

/* 8-axis SVG Radar Chart with 360ms quartic vertex morphing.
 * Zero dots, zero dashed gridlines, zero idle instructional footer text (readout appears strictly on hover). */
export function MorphingRadar({ pillars, series, size = 300, ariaLabel }: MorphingRadarProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const s0 = useMorphArray(
    pillars.map((p) => series[0]?.menu.benefit_scores[p.key] ?? 0),
    360
  );
  const s1 = useMorphArray(
    pillars.map((p) => series[1]?.menu.benefit_scores[p.key] ?? 0),
    360
  );
  const s2 = useMorphArray(
    pillars.map((p) => series[2]?.menu.benefit_scores[p.key] ?? 0),
    360
  );

  const morphedSeries = useMemo(
    () => [s0, s1, s2].slice(0, series.length),
    [s0, s1, s2, series.length]
  );

  const vb = 340;
  const cx = vb / 2;
  const cy = vb / 2;
  const radius = 94;
  const n = pillars.length;

  const coord = (idx: number, val: number, rScale = radius) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    const r = (val / 5) * rScale;
    return {
      x: Math.round((cx + r * Math.cos(angle)) * 10) / 10,
      y: Math.round((cy + r * Math.sin(angle)) * 10) / 10,
      angle,
    };
  };

  const hoveredPillar = hoveredIdx !== null ? pillars[hoveredIdx] : null;

  return (
    <div className="grid gap-1.5">
      <div className="relative mx-auto w-full" style={{ maxWidth: size }}>
        <svg
          viewBox={`0 40 ${vb} ${vb - 76}`}
          className="block h-auto w-full overflow-visible"
          role="img"
          aria-label={ariaLabel}
        >
          {[1, 2, 3, 4, 5].map((lv) => {
            const pts = Array.from({ length: n }, (_, i) => {
              const p = coord(i, lv);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(" ");
            return (
              <polygon
                key={lv}
                points={pts}
                fill="none"
                stroke={lv === 5 ? "var(--chart-axis)" : "var(--chart-grid)"}
                strokeWidth={lv === 5 ? 1.2 : 1}
              />
            );
          })}

          {pillars.map((p, i) => {
            const outer = coord(i, 5);
            const labelPos = coord(i, 5, radius + 24);
            const isHover = hoveredIdx === i;
            const anchor =
              Math.abs(Math.cos(outer.angle)) < 0.22
                ? "middle"
                : Math.cos(outer.angle) > 0
                  ? "start"
                  : "end";
            return (
              <g key={p.key}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x.toFixed(1)}
                  y2={outer.y.toFixed(1)}
                  stroke={isHover ? "var(--text-muted)" : "var(--chart-grid)"}
                  strokeWidth={isHover ? 1.4 : 1}
                />
                <text
                  x={labelPos.x.toFixed(1)}
                  y={(labelPos.y + 4).toFixed(1)}
                  textAnchor={anchor}
                  className="cursor-pointer select-none"
                  style={{
                    fontSize: "12px",
                    fontWeight: isHover ? 700 : 500,
                    fill: isHover ? "var(--text)" : "var(--text-muted)",
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") setHoveredIdx(i);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === "mouse") setHoveredIdx(null);
                  }}
                  onClick={() => setHoveredIdx((cur) => (cur === i ? null : i))}
                >
                  {PILLAR_COMPACT[p.key]}
                </text>
              </g>
            );
          })}

          {[1, 3, 5].map((lv) => (
            <text
              key={lv}
              x={cx + 5}
              y={(cy - (lv / 5) * radius + 4).toFixed(1)}
              style={{
                fontSize: "12px",
                fontFamily: "var(--font-mono)",
                fill: "var(--steel)",
              }}
            >
              {lv}
            </text>
          ))}

          {series.map((s, sIdx) => {
            const vals = morphedSeries[sIdx] ?? [];
            const pts = vals
              .map((v, i) => {
                const c = coord(i, v);
                return `${c.x.toFixed(1)},${c.y.toFixed(1)}`;
              })
              .join(" ");
            return (
              <polygon
                key={s.menu.id + sIdx}
                points={pts}
                fill={s.color}
                fillOpacity={series.length === 1 ? 0.16 : 0.11}
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            );
          })}

          {pillars.map((p, i) => {
            const mid = coord(i, 3.2);
            return (
              <rect
                key={`hit-${p.key}`}
                x={(mid.x - 24).toFixed(1)}
                y={(mid.y - 24).toFixed(1)}
                width={48}
                height={48}
                fill="transparent"
                className="cursor-pointer"
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHoveredIdx(i);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") setHoveredIdx(null);
                }}
                onClick={() => setHoveredIdx((cur) => (cur === i ? null : i))}
              >
                <title>
                  {`${p.key}: ${series
                    .map((s) => `${s.menu.name} ${s.menu.benefit_scores[p.key] ?? 0}/5`)
                    .join(", ")}`}
                </title>
              </rect>
            );
          })}
        </svg>
      </div>

      {/* Live readout appears ONLY when inspecting an axis — zero idle helper text */}
      <div
        aria-live="polite"
        className="flex min-h-[20px] flex-wrap items-center justify-between gap-2 text-xs text-muted"
      >
        {hoveredPillar && (
          <>
            <span className="inline-flex items-center gap-1.5 font-semibold text-text">
              <span
                className="swatch-bar"
                style={{ background: PILLAR_COLOR[hoveredPillar.key as BenefitPillarKey] }}
              />
              {PILLAR_COMPACT[hoveredPillar.key]}
            </span>
            <span className="flex flex-wrap items-center gap-2.5 font-mono text-text">
              {series.map((s) => (
                <span key={s.menu.id} className="inline-flex items-center gap-1">
                  <span className="swatch-bar" style={{ background: s.color }} />
                  <strong>{s.menu.benefit_scores[hoveredPillar.key] ?? 0}/5</strong>
                </span>
              ))}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
