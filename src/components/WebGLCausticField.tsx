"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

interface WebGLCausticFieldProps {
  colorHex: string;
  pulseKey?: string | number;
  pointerX?: React.RefObject<number>;
  pointerY?: React.RefObject<number>;
  className?: string;
}

function parseHexToUnitRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) / 255,
      parseInt(clean.slice(2, 4), 16) / 255,
      parseInt(clean.slice(4, 6), 16) / 255,
    ];
  }
  return [0.16, 0.47, 0.84];
}

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/* Organic Cold-Pressed Botanical Caustic & Silk Contour Fragment Shader:
 * - Renders subtle refractive fluid interference waves calibrated to Apple White & Apple Black surfaces
 * - Responds to cursor gravity and radial shockwaves on bottle changes
 * - Zero garish neon clip; pure architectural glass-liquid aesthetics */
const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform vec3 u_color;
uniform float u_dark;
uniform float u_pulse;

float waveField(vec2 p, float t) {
  float v = 0.0;
  v += sin(p.x * 3.1 + t * 0.72 + cos(p.y * 2.4 - t * 0.45));
  v += sin(p.y * 3.8 - t * 0.58 + sin(p.x * 2.1 + t * 0.38)) * 0.85;
  v += cos((p.x + p.y) * 2.6 + t * 0.5) * 0.65;
  return v / 2.5;
}

void main() {
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 uv = v_uv;
  vec2 p = (uv - 0.5) * aspect * 2.1;
  vec2 m = (u_mouse - 0.5) * aspect * 2.1;

  // Smooth magnetic warp around pointer
  vec2 dm = p - m;
  float md = length(dm);
  p += normalize(dm + 0.0001) * exp(-md * 2.6) * 0.16;

  // Radial shockwave pulse expanding cleanly on bottle switch
  float rCenter = length((uv - vec2(0.42, 0.5)) * aspect);
  float ring = exp(-pow((rCenter - (1.0 - u_pulse) * 1.45) * 9.0, 2.0)) * u_pulse;

  float f1 = waveField(p, u_time);
  float f2 = waveField(p * 1.35 + vec2(f1 * 0.42, -f1 * 0.35), u_time * 0.85);

  // Fine refractive topographic contour lines (anti-aliased sine bands)
  float contours = smoothstep(0.90, 0.99, abs(sin(f2 * 7.5 + ring * 3.2)));
  float caustic = smoothstep(-0.15, 0.95, f2 * 0.5 + 0.5);

  // Soft spotlight mask centered behind the hero bottle deck
  float spot = exp(-pow(rCenter * 1.18, 2.0));

  vec3 baseBg = mix(vec3(1.0, 1.0, 1.0), vec3(0.063, 0.063, 0.071), u_dark);
  float tintStrength = mix(0.14, 0.24, u_dark);
  float lineStrength = mix(0.16, 0.26, u_dark);

  vec3 col = mix(baseBg, u_color, caustic * spot * tintStrength + ring * 0.14);
  col = mix(col, u_color, contours * (0.35 + spot * 0.65) * lineStrength);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function WebGLCausticField({
  colorHex,
  pulseKey,
  pointerX,
  pointerY,
  className,
}: WebGLCausticFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  const targetRgbRef = useRef<[number, number, number]>(parseHexToUnitRgb(colorHex));
  const curRgbRef = useRef<[number, number, number]>(parseHexToUnitRgb(colorHex));
  const pulseRef = useRef(0);
  const smoothMouseRef = useRef<[number, number]>([0.5, 0.5]);

  useEffect(() => {
    targetRgbRef.current = parseHexToUnitRgb(colorHex);
  }, [colorHex]);

  useEffect(() => {
    if (pulseKey !== undefined) {
      pulseRef.current = 1.0;
    }
  }, [pulseKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      typeof WebGLRenderingContext !== "undefined"
        ? (canvas.getContext("webgl", { alpha: false, antialias: true, powerPreference: "low-power" }) as WebGLRenderingContext | null)
        : null;

    let raf = 0;
    let t = 0;
    let ro: ResizeObserver | null = null;

    const isDarkTheme = () =>
      document.documentElement.dataset.theme === "dark" ||
      (!document.documentElement.dataset.theme &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);

    if (gl) {
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type);
        if (!sh) return null;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      };

      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      const prog = vs && fs ? gl.createProgram() : null;

      if (vs && fs && prog) {
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        gl.useProgram(prog);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        const locPos = gl.getAttribLocation(prog, "a_pos");
        gl.enableVertexAttribArray(locPos);
        gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

        const uTime = gl.getUniformLocation(prog, "u_time");
        const uRes = gl.getUniformLocation(prog, "u_res");
        const uMouse = gl.getUniformLocation(prog, "u_mouse");
        const uColor = gl.getUniformLocation(prog, "u_color");
        const uDark = gl.getUniformLocation(prog, "u_dark");
        const uPulse = gl.getUniformLocation(prog, "u_pulse");

        const resize = () => {
          const rect = canvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.max(1, Math.round(rect.width * dpr));
          canvas.height = Math.max(1, Math.round(rect.height * dpr));
          gl.viewport(0, 0, canvas.width, canvas.height);
        };
        resize();
        ro = new ResizeObserver(resize);
        ro.observe(canvas);

        const draw = () => {
          const cur = curRgbRef.current;
          const tgt = targetRgbRef.current;
          const rate = reduced ? 1 : 0.075;
          cur[0] += (tgt[0] - cur[0]) * rate;
          cur[1] += (tgt[1] - cur[1]) * rate;
          cur[2] += (tgt[2] - cur[2]) * rate;

          const mx = pointerX?.current ?? 0.5;
          const my = 1 - (pointerY?.current ?? 0.5);
          smoothMouseRef.current[0] += (mx - smoothMouseRef.current[0]) * 0.1;
          smoothMouseRef.current[1] += (my - smoothMouseRef.current[1]) * 0.1;

          pulseRef.current = Math.max(0, pulseRef.current - 0.024);

          gl.uniform1f(uTime, t);
          gl.uniform2f(uRes, canvas.width, canvas.height);
          gl.uniform2f(uMouse, smoothMouseRef.current[0], smoothMouseRef.current[1]);
          gl.uniform3f(uColor, cur[0], cur[1], cur[2]);
          gl.uniform1f(uDark, isDarkTheme() ? 1.0 : 0.0);
          gl.uniform1f(uPulse, reduced ? 0.0 : pulseRef.current);

          gl.drawArrays(gl.TRIANGLES, 0, 6);
        };

        if (reduced) {
          draw();
        } else {
          const loop = () => {
            if (!document.hidden) {
              t += 0.015;
              draw();
            }
            raf = requestAnimationFrame(loop);
          };
          raf = requestAnimationFrame(loop);
        }

        return () => {
          cancelAnimationFrame(raf);
          ro?.disconnect();
          gl.deleteBuffer(buf);
          gl.deleteProgram(prog);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
          gl.getExtension("WEBGL_lose_context")?.loseContext();
        };
      }
    }

    // Automatic Canvas2D fallback if WebGL is unavailable
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize2d = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize2d();
    ro = new ResizeObserver(resize2d);
    ro.observe(canvas);

    const draw2d = () => {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      const cur = curRgbRef.current;
      const tgt = targetRgbRef.current;
      cur[0] += (tgt[0] - cur[0]) * 0.08;
      cur[1] += (tgt[1] - cur[1]) * 0.08;
      cur[2] += (tgt[2] - cur[2]) * 0.08;
      const r = Math.round(cur[0] * 255);
      const g = Math.round(cur[1] * 255);
      const b = Math.round(cur[2] * 255);
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createRadialGradient(w * 0.42, h * 0.5, 20, w * 0.42, h * 0.5, Math.max(w * 0.5, 280));
      grad.addColorStop(0, `rgba(${r},${g},${b},0.16)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    };
    draw2d();
    return () => ro?.disconnect();
  }, [reduced, pointerX, pointerY]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className ?? "pointer-events-none absolute inset-0 h-full w-full"}
    />
  );
}
