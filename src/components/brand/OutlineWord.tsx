"use client";

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/* OutlineWord — adapted directly from Design System Satu NG (app/src/components/brand/OutlineWord.tsx).
 * Draws one display word in Allo (ROND 95) as a single merged outline with zero crossing lines;
 * on fine-pointer hover, tracking eases apart so the merged silhouette splits live between letters. */
export function OutlineWord({
  children,
  weight = 0.022,
  className,
  style,
}: {
  children: ReactNode;
  weight?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const id = `ow${useId().replace(/:/g, "")}`;
  const ref = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState(1.25);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      setW(Math.max(0.8, (parseFloat(getComputedStyle(el).fontSize) || 24) * weight));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [weight]);

  const s = Number((w / 1.28).toFixed(3));

  return (
    <>
      <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
        <filter id={id} x="-4%" y="-12%" width="108%" height="124%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation={s} result="soft" />
          <feComponentTransfer in="soft" result="inner">
            <feFuncA type="linear" slope="12" intercept={-10.3} />
          </feComponentTransfer>
          <feComposite in="SourceGraphic" in2="inner" operator="out" />
        </filter>
      </svg>
      <span ref={ref} className={className} style={{ ...style, filter: `url(#${id})` }}>
        {children}
      </span>
    </>
  );
}
