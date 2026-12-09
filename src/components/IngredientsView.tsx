"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Filter, Search, X } from "lucide-react";
import { IngredientSankey } from "@/components/charts/IngredientSankey";
import { BottlePhoto } from "@/components/ui/BottlePhoto";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { EASE_OUT, PILLAR_COLOR } from "@/lib/constants";
import { cx } from "@/lib/cx";
import type { BenefitPillar, IngredientStat, RejuveMenu } from "@/lib/types";

interface IngredientsViewProps {
  ingredients: IngredientStat[];
  pillars: BenefitPillar[];
  allMenus: RejuveMenu[];
  onApplyIngredientFilter: (ingredient: string) => void;
  onOpenDetail: (menu: RejuveMenu) => void;
}

export function IngredientsView({
  ingredients,
  pillars,
  allMenus,
  onApplyIngredientFilter,
  onOpenDetail,
}: IngredientsViewProps) {
  const [selectedName, setSelectedName] = useState<string>(ingredients[0]?.name ?? "");
  const [query, setQuery] = useState("");
  const reduced = usePrefersReducedMotion();

  const menuById = useMemo(() => new Map(allMenus.map((m) => [m.id, m])), [allMenus]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ingredients;
    return ingredients.filter((i) => i.name.toLowerCase().includes(q));
  }, [ingredients, query]);

  const activeStat =
    ingredients.find((i) => i.name === selectedName) ?? filteredList[0] ?? ingredients[0];

  const matchingMenus = useMemo(() => {
    if (!activeStat) return [];
    return activeStat.menu_ids
      .map((id) => menuById.get(id))
      .filter((m): m is RejuveMenu => Boolean(m))
      .sort((a, b) => b.total_benefit_score - a.total_benefit_score);
  }, [activeStat, menuById]);

  const maxCount = Math.max(1, ingredients[0]?.menu_count ?? 1);

  return (
    <div className="grid gap-5">
      {/* Bipartite flow diagram card */}
      <section className="rounded-card border border-border bg-surface p-5 shadow-card">
        <IngredientSankey
          ingredients={ingredients}
          pillars={pillars}
          selectedIngredient={activeStat?.name ?? null}
          onSelectIngredient={(name) => setSelectedName(name)}
        />
      </section>

      {/* Two-column ingredient directory & live menu breakdown */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Left: Searchable 48-ingredient index */}
        <section
          aria-label="Tracked natural ingredients"
          className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-card"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-md font-bold text-text">Tracked ingredients</h2>
            <span className="text-xs text-muted">
              <span className="font-mono font-semibold text-text">{filteredList.length}</span> shown
            </span>
          </div>

          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find an ingredient…"
              aria-label="Filter tracked ingredients"
              className="h-control w-full rounded-field border border-control-edge bg-surface pr-9 pl-10 text-sm text-text placeholder:text-muted"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear ingredient search"
                className="pressable absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-pill text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          <ul className="grid max-h-[520px] gap-1 overflow-y-auto pr-1">
            {filteredList.map((ing) => {
              const isSelected = activeStat?.name === ing.name;
              const pct = (ing.menu_count / maxCount) * 100;
              return (
                <li key={ing.name}>
                  <button
                    type="button"
                    onClick={() => setSelectedName(ing.name)}
                    className={cx(
                      "pressable grid h-row w-full cursor-pointer grid-cols-[minmax(0,1fr)_52px_32px] items-center gap-2 rounded-field px-3 text-left text-xs",
                      isSelected
                        ? "bg-sunken font-semibold text-text ring-1 ring-border"
                        : "text-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken"
                    )}
                  >
                    <span className="truncate">{ing.name}</span>
                    <span
                      aria-hidden="true"
                      className="relative block h-1.5 w-full overflow-hidden rounded-pill bg-border"
                    >
                      <span
                        className="absolute inset-y-0 left-0 rounded-pill bg-chart-1"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <span className="text-right font-mono text-muted">{ing.menu_count}</span>
                  </button>
                </li>
              );
            })}
            {filteredList.length === 0 && (
              <li className="py-6 text-center text-xs text-muted">
                No tracked ingredient matches “{query}”.
              </li>
            )}
          </ul>
        </section>

        {/* Right: Active ingredient detail + matching menus */}
        <section
          aria-label="Selected ingredient menus"
          className="min-w-0 rounded-card border border-border bg-surface p-5 shadow-card"
        >
          <AnimatePresence mode="wait" initial={false}>
            {activeStat && (
              <motion.div
                key={activeStat.name}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0.08 : 0.15, ease: EASE_OUT }}
                className="grid gap-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div className="grid gap-1">
                    <h2 className="allo-display text-lg font-extrabold text-text">
                      {activeStat.name}
                    </h2>
                    <p className="text-sm text-muted">
                      Used in <strong className="font-mono text-text">{activeStat.menu_count}</strong>{" "}
                      verified Re.juve menus across{" "}
                      <strong className="font-mono text-text">
                        {Object.keys(activeStat.categories).length}
                      </strong>{" "}
                      {Object.keys(activeStat.categories).length === 1 ? "category" : "categories"}.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplyIngredientFilter(activeStat.name)}
                    className="pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill bg-primary px-4 text-xs font-semibold text-on-primary"
                  >
                    <Filter aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Filter in Menus</span>
                  </button>
                </div>

                {/* Strongest associated benefit pillars */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted">Strongest benefit links:</span>
                  {activeStat.top_benefits.slice(0, 4).map((b) => (
                    <span
                      key={b.pillar}
                      className="inline-flex h-chip items-center gap-1.5 rounded-pill bg-sunken px-3 text-xs font-medium text-text"
                    >
                      <span
                        className="swatch-bar"
                        style={{ background: PILLAR_COLOR[b.pillar] }}
                      />
                      <span>{b.pillar}</span>
                    </span>
                  ))}
                </div>

                {/* Matching menus grid */}
                <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-2">
                  {matchingMenus.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onOpenDetail(m)}
                      className="pressable flex min-w-0 cursor-pointer items-center gap-3 rounded-field border border-border bg-surface p-2.5 text-left [@media(hover:hover)_and_(pointer:fine)]:hover:border-border-hover [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sunken"
                    >
                      <BottlePhoto menu={m} size="compact" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="drink-bar"
                            style={{ background: m.drink_color, height: "12px" }}
                          />
                          <span className="truncate text-sm font-semibold text-text">{m.name}</span>
                        </div>
                        <div className="truncate text-xs text-muted">
                          {m.category} ({m.total_benefit_score}/40)
                        </div>
                      </div>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-muted"
                        strokeWidth={1.75}
                      />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
