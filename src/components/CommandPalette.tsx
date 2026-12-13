"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BarChart3,
  Download,
  Leaf,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { BottlePhoto } from "@/components/ui/BottlePhoto";
import type { ChapterId } from "@/components/VerticalTopbar";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { EASE_OUT } from "@/lib/constants";
import { cx } from "@/lib/cx";
import type { IngredientStat, RejuveMenu } from "@/lib/types";
import type { ThemeMode } from "@/lib/theme";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  menus: RejuveMenu[];
  ingredients: IngredientStat[];
  themeMode: ThemeMode;
  onSelectMenu: (menu: RejuveMenu) => void;
  onSelectIngredient: (ingredient: string) => void;
  onJumpChapter: (chapter: ChapterId) => void;
  onToggleTheme: () => void;
  onDownloadJson: () => void;
}

type CommandEntry =
  | { kind: "menu"; id: string; menu: RejuveMenu }
  | { kind: "ingredient"; id: string; stat: IngredientStat }
  | {
      kind: "action";
      id: string;
      label: string;
      hint: string;
      icon: "insights" | "theme" | "download" | "compare";
      run: () => void;
    };

export function CommandPalette({
  open,
  onClose,
  menus,
  ingredients,
  themeMode,
  onSelectMenu,
  onSelectIngredient,
  onJumpChapter,
  onToggleTheme,
  onDownloadJson,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (open) {
      if (!triggerRef.current) {
        triggerRef.current = document.activeElement as HTMLElement | null;
      }
      const mainEl = document.getElementById("main-shell");
      if (mainEl) mainEl.setAttribute("inert", "");
      setQuery("");
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
      return () => {
        mainEl?.removeAttribute("inert");
      };
    } else {
      const mainEl = document.getElementById("main-shell");
      if (mainEl) mainEl.removeAttribute("inert");
      triggerRef.current?.focus({ preventScroll: true });
      triggerRef.current = null;
    }
  }, [open]);

  const results = useMemo<CommandEntry[]>(() => {
    const q = query.trim().toLowerCase();

    const quickActions: Array<Extract<CommandEntry, { kind: "action" }>> = [
      {
        kind: "action",
        id: "act-compare",
        label: "Compare bottles",
        hint: "Head-to-head",
        icon: "compare",
        run: () => onJumpChapter("compare"),
      },
      {
        kind: "action",
        id: "act-insights",
        label: "Open Botanical atlas",
        hint: "Observatory",
        icon: "insights",
        run: () => onJumpChapter("atlas"),
      },
      {
        kind: "action",
        id: "act-theme",
        label: themeMode === "dark" ? "Light mode" : "Dark mode",
        hint: "Appearance",
        icon: "theme",
        run: onToggleTheme,
      },
      {
        kind: "action",
        id: "act-json",
        label: "Download JSON",
        hint: "76 menus",
        icon: "download",
        run: onDownloadJson,
      },
    ];

    if (!q) {
      const featured = menus.filter((m) => Boolean(m.image)).slice(0, 5);
      return [
        ...featured.map((menu) => ({ kind: "menu" as const, id: `m-${menu.id}`, menu })),
        ...quickActions,
      ];
    }

    const matchedMenus = menus
      .filter((m) =>
        `${m.name} ${m.category} ${m.subline} ${m.ingredients.join(" ")} ${m.benefit_summary}`
          .toLowerCase()
          .includes(q)
      )
      .sort((a, b) => {
        const aStarts = a.name.toLowerCase().startsWith(q) ? 1 : 0;
        const bStarts = b.name.toLowerCase().startsWith(q) ? 1 : 0;
        return (
          bStarts - aStarts ||
          Number(Boolean(b.image)) - Number(Boolean(a.image)) ||
          b.total_benefit_score - a.total_benefit_score
        );
      })
      .slice(0, 6)
      .map((menu) => ({ kind: "menu" as const, id: `m-${menu.id}`, menu }));

    const matchedIngredients = ingredients
      .filter((i) => i.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((stat) => ({ kind: "ingredient" as const, id: `i-${stat.name}`, stat }));

    const matchedActions = quickActions.filter((a) =>
      `${a.label} ${a.hint}`.toLowerCase().includes(q)
    );

    return [...matchedMenus, ...matchedIngredients, ...matchedActions];
  }, [query, menus, ingredients, themeMode, onJumpChapter, onToggleTheme, onDownloadJson]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeEntry = useCallback(
    (entry: CommandEntry) => {
      if (entry.kind === "menu") {
        onSelectMenu(entry.menu);
      } else if (entry.kind === "ingredient") {
        onSelectIngredient(entry.stat.name);
      } else {
        entry.run();
      }
      onClose();
    },
    [onSelectMenu, onSelectIngredient, onClose]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (results.length > 0 ? (i + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (results.length > 0 ? (i - 1 + results.length) % results.length : 0));
      } else if (e.key === "Enter" && results[activeIndex]) {
        e.preventDefault();
        executeEntry(results[activeIndex]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, activeIndex, onClose, executeEntry]);

  const renderActionIcon = (icon: "insights" | "theme" | "download" | "compare") => {
    if (icon === "insights") return <BarChart3 aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />;
    if (icon === "download") return <Download aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />;
    if (icon === "compare") return <Sparkles aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />;
    return themeMode === "dark" ? (
      <Sun aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />
    ) : (
      <Moon aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cmd-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.08 : 0.16, ease: EASE_OUT }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          style={{ backgroundColor: "var(--scrim)" }}
          data-scroll-lock
          className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[calc(12px_+_var(--safe-t))] sm:px-4 rail:pt-[12vh]"
        >
          <motion.div
            key="cmd-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Search drinks and ingredients"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: reduced ? 0.08 : 0.18, ease: EASE_OUT }}
            style={{ backgroundColor: "var(--surface)", isolation: "isolate" }}
            className="flex max-h-[calc(100dvh_-_var(--safe-t)_-_var(--safe-b)_-_24px)] w-full max-w-[560px] flex-col overflow-hidden rounded-floating bg-surface shadow-floating"
          >
            <div className="flex shrink-0 items-center gap-3 px-4 py-2.5 sm:py-3.5">
              <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search drinks or ingredients…"
                aria-label="Search drinks or ingredients"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                className="min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-muted"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="pressable inline-flex h-control-sm w-control-sm cursor-pointer items-center justify-center rounded-pill text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="pressable inline-flex h-control-sm cursor-pointer items-center rounded-pill bg-sunken px-2.5 text-xs font-bold text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
              >
                <span className="pointer-coarse:hidden">Esc</span>
                <span className="hidden pointer-coarse:inline">Close</span>
              </button>
            </div>

            <ul
              role="listbox"
              aria-label="Search results"
              className="grid min-h-0 grid-cols-[minmax(0,1fr)] gap-1 overflow-y-auto overscroll-contain px-2 pb-2 rail:max-h-[56vh]"
            >
              {results.map((entry, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={entry.id} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onPointerEnter={() => setActiveIndex(idx)}
                      onClick={() => executeEntry(entry)}
                      className={cx(
                        "pressable flex w-full cursor-pointer items-center gap-3 rounded-field px-3 py-2 text-left whitespace-nowrap transition-colors duration-150",
                        isActive ? "bg-sunken text-text" : "bg-surface text-text"
                      )}
                    >
                      {entry.kind === "menu" && (
                        <>
                          <BottlePhoto menu={entry.menu} size="compact" />
                          <span className="min-w-0 flex-1 truncate text-sm font-bold text-text">
                            {entry.menu.name}
                          </span>
                          <span className="hidden shrink-0 text-xs text-muted sm:inline">{entry.menu.category}</span>
                          <span className="shrink-0 text-xs font-bold text-text">
                            {entry.menu.total_benefit_score}/40
                          </span>
                        </>
                      )}

                      {entry.kind === "ingredient" && (
                        <>
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-field bg-sunken">
                            <Leaf aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-bold text-text">
                            {entry.stat.name}
                          </span>
                          <span className="shrink-0 text-xs text-muted">
                            <span className="font-bold text-text">
                              {entry.stat.menu_count}
                            </span>{" "}
                            drinks
                          </span>
                        </>
                      )}

                      {entry.kind === "action" && (
                        <>
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-field bg-sunken">
                            {renderActionIcon(entry.icon)}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-bold text-text">
                            {entry.label}
                          </span>
                          <span className="shrink-0 text-xs text-muted">{entry.hint}</span>
                          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.75} />
                        </>
                      )}
                    </button>
                  </li>
                );
              })}

              {results.length === 0 && (
                <li className="px-4 py-8 text-center text-sm text-muted">
                  No matches for “{query}”.
                </li>
              )}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
