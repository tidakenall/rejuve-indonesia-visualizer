"use client";

import { useEffect, useRef, useState } from "react";
import type { RejuveMenu } from "@/lib/types";
import { cx } from "@/lib/cx";

interface BottlePhotoProps {
  menu: RejuveMenu;
  size?: "card" | "detail" | "compact";
  priority?: boolean;
  className?: string;
}

/* Borderless Re.juve studio bottle photo cutout:
 * - Zero borders, zero colored fallback sticks
 * - Blends official studio cyclorama cleanly onto warm alabaster (#F5F3EE) via .bottle-cutout */
export function BottlePhoto({ menu, size = "card", priority = false, className }: BottlePhotoProps) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const src = menu.image?.local_path ?? null;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, [src]);

  const frameClass =
    size === "detail"
      ? "aspect-square w-[176px] rounded-[20px]"
      : size === "compact"
        ? "h-11 w-11 rounded-[12px]"
        : "mx-auto aspect-square h-[192px] w-[192px] rounded-[20px]";

  if (!src || failed) {
    return (
      <div
        className={cx(
          "relative flex shrink-0 flex-col items-center justify-center overflow-hidden bg-sunken text-center",
          frameClass,
          className
        )}
      >
        <span
          className={cx(
            "font-black tracking-tight text-muted/40",
            size === "compact" ? "text-xs" : "text-2xl"
          )}
        >
          {menu.name.slice(0, 2).toUpperCase()}
        </span>
        {size !== "compact" && (
          <span className="mt-1 px-3 text-xs text-muted">
            {menu.availability_status === "Archive / legacy"
              ? "Archive menu"
              : "Photo not listed"}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cx(
        "relative shrink-0 overflow-hidden bg-bottle-plinth p-1.5",
        frameClass,
        className
      )}
    >
      <img
        ref={imgRef}
        src={src}
        alt=""
        width={menu.image?.width ?? 640}
        height={menu.image?.height ?? 640}
        loading={priority ? "eager" : "lazy"}
        onError={() => setFailed(true)}
        className="bottle-cutout h-full w-full object-contain object-center"
      />
    </div>
  );
}
