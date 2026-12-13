"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, type MotionValue } from "motion/react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Menu,
  Monitor,
  Moon,
  Search,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { EASE_OUT, UI_SPRING } from "@/lib/constants";
import type { ThemeMode } from "@/lib/theme";
import { cx } from "@/lib/cx";

export type ChapterId = "collection" | "compare" | "atlas";

const CHAPTERS: Array<{ id: ChapterId; label: string }> = [
  { id: "collection", label: "Shopcase" },
  { id: "compare", label: "Compare" },
  { id: "atlas", label: "Atlas" },
];

interface VerticalTopbarProps {
  mode: "home" | "detail";
  reduced: boolean;
  mounted?: boolean;
  scrollProgress?: MotionValue<number>;
  /* Home mode navigation */
  activeChapter?: ChapterId;
  compareCount?: number;
  onJumpChapter?: (id: ChapterId) => void;
  onOpenSearch?: () => void;
  onOpenAbout?: () => void;
  /* Detail mode navigation */
  prevMenu?: { id: string; name: string } | null;
  nextMenu?: { id: string; name: string } | null;
  rankLabel?: string;
  /* Shared audio & theme controls */
  soundOn: boolean;
  onToggleSound: () => void;
  themeMode: ThemeMode;
  onSelectTheme?: (mode: ThemeMode) => void;
  onToggleThemeQuick?: () => void;
}

/* Fold-on-Scroll 90°-Rotated Architectural Topbar-Rail ("sidebar that looks like a topbar"):
 * - At Hero (scrollY < 96): Full 64px obsidian vertical spine sits cleanly unfolded on the left edge.
 * - While scrolling (scrollY >= 96): Automatically FOLDS smoothly off-canvas into a razor-thin 6px
 *   scroll-progress edge spine + compact floating unfold handle so the viewport opens 100% edge-to-edge.
 * - Hovering the left edge or clicking the handle immediately unfolds the full architectural rail.
 * - Phones, upright or sideways (bar:): Slim floating obsidian pill + left slide-out architectural drawer. */
export function VerticalTopbar({
  mode,
  reduced,
  mounted = true,
  scrollProgress,
  activeChapter = "collection",
  compareCount = 0,
  onJumpChapter,
  onOpenSearch,
  onOpenAbout,
  prevMenu,
  nextMenu,
  rankLabel,
  soundOn,
  onToggleSound,
  themeMode,
  onSelectTheme,
  onToggleThemeQuick,
}: VerticalTopbarProps) {
  const [scrolledDown, setScrolledDown] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const themeWrapRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const past = y > 40;
      setScrolledDown(past);
      if (past) {
        setPinned(false);
        setHovered(false);
        setThemeOpen(false);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!themeOpen) return;
    const onDown = (e: MouseEvent) => {
      if (themeWrapRef.current && !themeWrapRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setThemeOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [themeOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const trigger = menuButtonRef.current;
    closeButtonRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      trigger?.focus({ preventScroll: true });
    };
  }, [mobileOpen]);

  const isFolded = scrolledDown && !hovered && !pinned && !themeOpen;

  const verticalStyle = {
    writingMode: "vertical-rl" as const,
    transform: "rotate(180deg)",
  };

  const brandText = (
    <span className="inline-flex items-baseline gap-1 whitespace-nowrap text-[12px] tracking-[0.01em]">
      <span className="allo-brand font-black text-[#F5F3EE]">the side</span>
      <span className="font-bold text-[#F5F3EE]/45">:</span>
      <span className="font-bold text-[#F5F3EE]/78">rejuve menu lab</span>
    </span>
  );

  const ThemeIcon =
    themeMode === "light" ? Sun : themeMode === "dark" ? Moon : Monitor;

  const activeChapterLabel =
    CHAPTERS.find((c) => c.id === activeChapter)?.label ?? "Shopcase";

  return (
    <>
      {/* DESKTOP: Fold-on-Scroll 64px Left Architectural Vertical Topbar-Rail */}
      <div
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
        className="fixed inset-y-0 left-0 z-50 hidden rail:block"
      >
        {/* Invisible 22px edge hot-zone so hovering left edge effortlessly unfolds rail while scrolled */}
        <div aria-hidden="true" className="fixed inset-y-0 left-0 w-[22px]" />

        {/* Live razor-thin vertical scroll progress track docked along absolute left edge when folded */}
        {mounted && !reduced && scrollProgress && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 left-0 z-40 w-[3px] bg-black/15"
          >
            <motion.div
              style={{ scaleY: scrollProgress }}
              className="h-full w-full origin-top bg-[#F5F3EE] mix-blend-difference"
            />
          </div>
        )}

        {/* Compact Folded Handle Pill (visible strictly when folded on scroll) */}
        <AnimatePresence>
          {isFolded && (
            <motion.button
              key="folded-rail-handle"
              type="button"
              onClick={() => setPinned(true)}
              aria-label="Unfold navigation rail"
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: -16 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="pressable fixed top-1/2 left-2 z-50 flex -translate-y-1/2 cursor-pointer flex-col items-center gap-2.5 rounded-pill bg-[#090A09]/92 px-2 py-3.5 text-[#F5F3EE] shadow-[0_14px_32px_-8px_rgba(0,0,0,0.45)] backdrop-blur-md [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#090A09]"
            >
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 opacity-80" strokeWidth={2.2} />
              <span
                style={verticalStyle}
                className="text-xs font-bold tracking-wide text-[#F5F3EE]/85"
              >
                {mode === "home" ? activeChapterLabel : "Menu"}
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Full 64px Vertical Architectural Topbar Spine (slides cleanly in/out, exact h-dvh) */}
        <motion.aside
          aria-label="Primary navigation rail"
          data-folded={isFolded ? "true" : "false"}
          initial={false}
          animate={{ x: isFolded ? -72 : 0 }}
          transition={
            reduced
              ? { duration: 0.08 }
              : { type: "spring", stiffness: 400, damping: 38, mass: 0.72 }
          }
          className="fixed top-0 left-0 z-50 flex h-dvh w-16 flex-col items-center justify-between bg-[#090A09] py-4 text-[#F5F3EE] shadow-[16px_0_40px_-20px_rgba(0,0,0,0.45)]"
        >
          {/* Live vertical scroll progress bar along the inner right edge */}
          {mounted && !reduced && scrollProgress && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-[2px] bg-white/10"
            >
              <motion.div
                style={{ scaleY: scrollProgress }}
                className="h-full w-full origin-top bg-[#F5F3EE]"
              />
            </div>
          )}

          {/* Top: Vertical Brand Lockup */}
          {mode === "home" ? (
            <button
              type="button"
              onClick={() => {
                setPinned(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              style={verticalStyle}
              className="pressable cursor-pointer py-1 text-left transition-opacity [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-80"
            >
              {brandText}
            </button>
          ) : (
            <Link
              href="/"
              style={verticalStyle}
              className="pressable py-1 text-left transition-opacity [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-80"
            >
              {brandText}
            </Link>
          )}

          {/* Center: Vertical Topbar Chapters (Home) or Back + Prev/Next (Detail) */}
          {mode === "home" ? (
            <nav aria-label="Chapters" className="flex flex-col items-center gap-2">
              {CHAPTERS.map((ch) => {
                const isActive = activeChapter === ch.id;
                const badge = ch.id === "compare" && compareCount > 0 ? compareCount : null;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setPinned(false);
                      setHovered(false);
                      onJumpChapter?.(ch.id);
                    }}
                    className={cx(
                      "pressable relative flex w-10 cursor-pointer items-center justify-center rounded-pill py-3.5 text-xs font-bold transition-colors",
                      isActive
                        ? "text-[#090A09]"
                        : "text-[#F5F3EE]/55 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="vertical-topbar-pill"
                        transition={reduced ? { duration: 0 } : UI_SPRING}
                        className="absolute inset-0 rounded-pill bg-[#F5F3EE]"
                      />
                    )}
                    <span
                      style={verticalStyle}
                      className="relative inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <span>{ch.label}</span>
                      {badge !== null && (
                        <span className="font-extrabold opacity-80">({badge})</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>
          ) : (
            <nav aria-label="Formula navigation" className="flex flex-col items-center gap-3">
              <Link
                href="/"
                className="pressable inline-flex w-10 flex-col items-center justify-center gap-1.5 rounded-pill bg-[#F5F3EE] py-3.5 text-xs font-bold text-[#090A09] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white"
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span style={verticalStyle} className="whitespace-nowrap">
                  Shopcase
                </span>
              </Link>

              {rankLabel && (
                <span style={verticalStyle} className="text-xs font-bold text-[#F5F3EE]/50">
                  {rankLabel}
                </span>
              )}

              <div className="flex flex-col items-center gap-1.5">
                {prevMenu && (
                  <Link
                    href={`/drink/${prevMenu.id}`}
                    aria-label={`Previous: ${prevMenu.name}`}
                    title={`Previous: ${prevMenu.name}`}
                    className="pressable inline-flex h-row w-row items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
                  >
                    <ChevronLeft aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                  </Link>
                )}
                {nextMenu && (
                  <Link
                    href={`/drink/${nextMenu.id}`}
                    aria-label={`Next: ${nextMenu.name}`}
                    title={`Next: ${nextMenu.name}`}
                    className="pressable inline-flex h-row w-row items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
                  >
                    <ChevronRight aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                  </Link>
                )}
              </div>
            </nav>
          )}

          {/* Bottom: Stacked Borderless Functional Utilities */}
          <div className="flex flex-col items-center gap-1.5">
            {mode === "home" && onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search drinks or ingredients"
                title="Search (⌘K)"
                className="pressable inline-flex h-row w-row cursor-pointer items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
              >
                <Search aria-hidden="true" className="h-4 w-4" strokeWidth={1.85} />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}
              title={soundOn ? "Mute sound" : "Enable sound"}
              className={cx(
                "pressable inline-flex h-row w-row cursor-pointer items-center justify-center rounded-pill transition-colors",
                soundOn
                  ? "bg-[#F5F3EE] text-[#090A09]"
                  : "bg-white/10 text-[#F5F3EE]/75 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]"
              )}
            >
              {soundOn ? (
                <Volume2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <VolumeX aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>

            {mode === "home" && onOpenAbout && (
              <button
                type="button"
                onClick={onOpenAbout}
                aria-label="About this data"
                title="Data & sources"
                className="pressable inline-flex h-row w-row cursor-pointer items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE]/75 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F5F3EE]"
              >
                <Info aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}

            <div ref={themeWrapRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  if (onSelectTheme) setThemeOpen((o) => !o);
                  else onToggleThemeQuick?.();
                }}
                aria-label="Appearance"
                aria-expanded={onSelectTheme ? themeOpen : undefined}
                aria-haspopup={onSelectTheme ? "menu" : undefined}
                title="Appearance"
                className="pressable inline-flex h-row w-row cursor-pointer items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
              >
                <ThemeIcon aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <AnimatePresence>
                {onSelectTheme && themeOpen && (
                  <motion.div
                    role="menu"
                    aria-label="Theme"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, x: -6, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, x: -6, scale: 0.98 }}
                    transition={{ duration: reduced ? 0.08 : 0.14, ease: EASE_OUT }}
                    style={{ backgroundColor: "var(--surface)" }}
                    className="absolute bottom-0 left-[56px] w-44 rounded-floating bg-surface p-1.5 text-text shadow-floating"
                  >
                    {(
                      [
                        ["light", "Alabaster", Sun],
                        ["dark", "Obsidian", Moon],
                        ["system", "System", Monitor],
                      ] as const
                    ).map(([m, label, Icon]) => {
                      const selected = themeMode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            onSelectTheme(m);
                            setThemeOpen(false);
                          }}
                          className={cx(
                            "pressable flex h-row w-full cursor-pointer items-center gap-2.5 rounded-field px-3 text-left text-sm",
                            selected
                              ? "bg-sunken font-bold text-text"
                              : "text-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken"
                          )}
                        >
                          <Icon aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />
                          <span className="flex-1">{label}</span>
                          {selected && (
                            <Check aria-hidden="true" className="h-4 w-4 text-primary" strokeWidth={2} />
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.aside>
      </div>

      {/* PHONES (bar:): Slim Floating Obsidian Capsule + Left Slide-Out Side Drawer */}
      <div className="fixed top-[calc(12px_+_var(--safe-t))] right-[calc(12px_+_var(--safe-r))] left-[calc(12px_+_var(--safe-l))] z-50 flex h-13 items-center justify-between gap-2 rounded-pill border border-[#F5F3EE]/[0.12] bg-[#090A09]/92 pr-1.5 pl-4.5 text-[#F5F3EE] shadow-floating backdrop-blur-md rail:hidden">
        {mode === "home" ? (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex h-control min-w-0 items-center truncate text-left"
          >
            {brandText}
          </button>
        ) : (
          <Link
            href="/"
            aria-label="Back to shopcase"
            className="inline-flex h-control min-w-0 items-center gap-2 truncate text-sm font-bold text-[#F5F3EE]"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span className="truncate">Shopcase</span>
          </Link>
        )}

        <div className="flex shrink-0 items-center gap-1.5">
          {mode === "detail" && prevMenu && (
            <Link
              href={`/drink/${prevMenu.id}`}
              aria-label={`Previous: ${prevMenu.name}`}
              className="pressable inline-flex h-control-sm w-control-sm items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE]"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
            </Link>
          )}
          {mode === "detail" && nextMenu && (
            <Link
              href={`/drink/${nextMenu.id}`}
              aria-label={`Next: ${nextMenu.name}`}
              className="pressable inline-flex h-control-sm w-control-sm items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE]"
            >
              <ChevronRight aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
            </Link>
          )}
          {mode === "home" && onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search"
              className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE]"
            >
              <Search aria-hidden="true" className="h-4 w-4" strokeWidth={1.85} />
            </button>
          )}
          <button
            type="button"
            ref={menuButtonRef}
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE]"
          >
            <Menu aria-hidden="true" className="h-4 w-4" strokeWidth={1.85} />
          </button>
        </div>
      </div>

      {/* Mobile Left Architectural Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-rail-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileOpen(false);
            }}
            data-scroll-lock
            className="fixed inset-0 z-[60] bg-black/55 rail:hidden"
          >
            <motion.nav
              key="mobile-rail-drawer"
              aria-label="Mobile navigation"
              initial={reduced ? { opacity: 0 } : { x: "-100%" }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { x: "-100%" }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="flex h-full w-[min(300px,84vw)] flex-col justify-between gap-6 overflow-y-auto overscroll-contain border-r border-[#F5F3EE]/[0.12] bg-[#090A09] pt-[calc(18px_+_var(--safe-t))] pr-5 pb-[calc(20px_+_var(--safe-b))] pl-[calc(20px_+_var(--safe-l))] text-[#F5F3EE]"
            >
              <div className="grid gap-6">
                <div className="flex items-center justify-between gap-2">
                  {brandText}
                  <button
                    type="button"
                    ref={closeButtonRef}
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill bg-white/10 text-[#F5F3EE]"
                  >
                    <X aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>

                {mode === "home" ? (
                  <div className="grid gap-1.5">
                    {CHAPTERS.map((ch) => {
                      const isActive = activeChapter === ch.id;
                      const badge = ch.id === "compare" && compareCount > 0 ? compareCount : null;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            onJumpChapter?.(ch.id);
                            setMobileOpen(false);
                          }}
                          className={cx(
                            "pressable flex h-11 cursor-pointer items-center justify-between rounded-pill px-4 text-left text-base font-bold",
                            isActive
                              ? "bg-[#F5F3EE] text-[#090A09]"
                              : "text-[#F5F3EE]/75 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10"
                          )}
                        >
                          <span>{ch.label}</span>
                          {badge !== null && <span className="text-xs font-extrabold">({badge})</span>}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid gap-2">
                    <Link
                      href="/"
                      onClick={() => setMobileOpen(false)}
                      className="pressable flex h-11 items-center gap-2 rounded-pill bg-[#F5F3EE] px-4 text-sm font-bold text-[#090A09]"
                    >
                      <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                      <span>Back to Shopcase</span>
                    </Link>
                    {prevMenu && (
                      <Link
                        href={`/drink/${prevMenu.id}`}
                        onClick={() => setMobileOpen(false)}
                        className="pressable flex h-control items-center justify-between rounded-pill bg-white/10 px-4 text-xs font-bold text-[#F5F3EE]"
                      >
                        <span className="truncate">Prev: {prevMenu.name}</span>
                        <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
                      </Link>
                    )}
                    {nextMenu && (
                      <Link
                        href={`/drink/${nextMenu.id}`}
                        onClick={() => setMobileOpen(false)}
                        className="pressable flex h-control items-center justify-between rounded-pill bg-white/10 px-4 text-xs font-bold text-[#F5F3EE]"
                      >
                        <span className="truncate">Next: {nextMenu.name}</span>
                        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="pressable flex h-control cursor-pointer items-center justify-between rounded-pill bg-white/10 px-4 text-xs font-bold text-[#F5F3EE]"
                >
                  <span>Sound effects</span>
                  <span>{soundOn ? "On" : "Off"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onSelectTheme) {
                      onSelectTheme(themeMode === "dark" ? "light" : "dark");
                    } else {
                      onToggleThemeQuick?.();
                    }
                  }}
                  className="pressable flex h-control cursor-pointer items-center justify-between rounded-pill bg-white/10 px-4 text-xs font-bold text-[#F5F3EE]"
                >
                  <span>Appearance</span>
                  <span className="capitalize">{themeMode}</span>
                </button>
                {mode === "home" && onOpenAbout && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAbout();
                    }}
                    className="pressable flex h-control cursor-pointer items-center justify-between rounded-pill bg-white/10 px-4 text-xs font-bold text-[#F5F3EE]"
                  >
                    <span>Data &amp; JSON</span>
                    <Info aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
