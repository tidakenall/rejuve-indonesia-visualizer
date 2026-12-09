"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from "motion/react";
import {
  ArrowUp,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Activity,
  X,
} from "lucide-react";
import { EditorialHero } from "@/components/EditorialHero";
import { TwelveIconsStage } from "@/components/TwelveIconsStage";
import { HoverRevealIndex } from "@/components/HoverRevealIndex";
import { VerticalTopbar, type ChapterId } from "@/components/VerticalTopbar";
import { BotanicalAtlas } from "@/components/BotanicalAtlas";
import { CollectionEditorialView } from "@/components/CollectionEditorialView";
import { MatrixView } from "@/components/MatrixView";
import { CompareView } from "@/components/CompareView";
import { FilterSheet, type SortField, type StatusFilter } from "@/components/FilterSheet";
import { AboutDialog } from "@/components/AboutDialog";
import { CommandPalette } from "@/components/CommandPalette";
import { MenuDetailDialog } from "@/components/MenuDetailDialog";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { playSwitch, readSoundEnabled, setSoundEnabled } from "@/lib/sound";
import {
  EASE_OUT,
  PILLAR_COMPACT,
  SPOTLIGHT_MENU_IDS,
  UI_SPRING,
} from "@/lib/constants";
import { applyTheme, readStoredTheme, type ThemeMode } from "@/lib/theme";
import { cx } from "@/lib/cx";
import type {
  BenefitPillarKey,
  RejuveDataset,
  RejuveMenu,
} from "@/lib/types";

type MenuViewMode = "gallery" | "index" | "matrix";

const CATEGORY_SHORT: Record<string, string> = {
  "Cold-Pressed Juice": "Juice",
  "Cold-Pressed Elixirs": "Elixirs",
  "Wellness SHOTs": "SHOTs",
  Smoothies: "Smoothies",
  "Plant-Based Milk": "Plant Milk",
  "Cold-Pressed Coffee": "Coffee",
  "Healthy Snacks": "Snacks",
};

interface RejuveExplorerProps {
  dataset: RejuveDataset;
}

/* Full 5-Chapter Awwwards Scrollytelling Next.js 15 App:
 * 01. Full-Viewport Obsidian Hero (4 Hasselblad macro liquid worlds + floating 3D bottle)
 * 02. Sticky Scroll-Driven Horizontal Bottle Runway (velocity-skew momentum)
 * 03. Warm Raw Travertine Collection (Gallery | Hover-Reveal Index | Spatial Canvas | Matrix)
 * 04. Dark Obsidian Botanical Alchemy Lab (60fps sloshing liquid vessel + Compare studio)
 * 05. Warm Travertine Botanical Atlas (Benefit Map, Donut, Bars, Heatmap, Sankey + Drag Physics) */
export function RejuveExplorer({ dataset }: RejuveExplorerProps) {
  const reduced = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 36,
    mass: 0.4,
  });

  // Active scroll-spy chapter & sub-view modes
  const [activeChapter, setActiveChapter] = useState<ChapterId>("collection");
  const [menuView, setMenuView] = useState<MenuViewMode>("gallery");

  // Overlays, Sound & Theme
  const [filterOpen, setFilterOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>("system");

  // Filters & sort
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [benefitFilter, setBenefitFilter] = useState<BenefitPillarKey | null>(null);
  const [ingredientFilter, setIngredientFilter] = useState<string | null>(null);
  const [onlyPlant, setOnlyPlant] = useState(false);
  const [onlySpiced, setOnlySpiced] = useState(false);
  const [onlyProtein, setOnlyProtein] = useState(false);
  const [onlyPhotos, setOnlyPhotos] = useState(false);
  const [sortField, setSortField] = useState<SortField>("featured");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const hasInteractedFiltersRef = useRef(false);

  // Compare list (up to 3) & Quick Detail modal
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [detailMenuId, setDetailMenuId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const scrollToSection = useCallback((id: string) => {
    playSwitch();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  useEffect(() => {
    setMounted(true);
    setThemeMode(readStoredTheme());
    setSoundOn(readSoundEnabled());
  }, []);

  // Scroll spy for floating header chapter highlight
  useEffect(() => {
    const ids: ChapterId[] = ["collection", "compare", "atlas"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveChapter(entry.target.id as ChapterId);
          }
        }
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0.01 }
    );
    elements.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Keyboard shortcuts: Cmd/Ctrl+K or / opens Search palette; 1-3 jumps chapters
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDetailMenuId(null);
        setFilterOpen(false);
        setAboutOpen(false);
        setCmdOpen((o) => !o);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isTyping || detailMenuId !== null || cmdOpen || filterOpen || aboutOpen) return;

      if (e.key === "/") {
        e.preventDefault();
        setCmdOpen(true);
      } else if (e.key === "1") scrollToSection("collection");
      else if (e.key === "2") scrollToSection("compare");
      else if (e.key === "3") scrollToSection("atlas");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detailMenuId, cmdOpen, filterOpen, aboutOpen, scrollToSection]);

  const handleSelectTheme = (mode: ThemeMode) => {
    setThemeMode(mode);
    applyTheme(mode);
  };

  const handleToggleLightDark = useCallback(() => {
    const next: ThemeMode = themeMode === "dark" ? "light" : "dark";
    setThemeMode(next);
    applyTheme(next);
  }, [themeMode]);

  const runwayMenus = useMemo(() => {
    const byId = new Map(dataset.menus.map((m) => [m.id, m]));
    return SPOTLIGHT_MENU_IDS.map((id) => byId.get(id)).filter(
      (m): m is RejuveMenu => Boolean(m && m.image)
    );
  }, [dataset.menus]);

  const matchesFilters = useCallback(
    (
      m: RejuveMenu,
      overrides?: Partial<{
        search: string;
        categoryFilter: string;
        statusFilter: StatusFilter;
        benefitFilter: BenefitPillarKey | null;
        ingredientFilter: string | null;
        onlyPlant: boolean;
        onlySpiced: boolean;
        onlyProtein: boolean;
        onlyPhotos: boolean;
      }>
    ) => {
      const q = (overrides?.search ?? search).trim().toLowerCase();
      const cat = overrides?.categoryFilter ?? categoryFilter;
      const st = overrides?.statusFilter ?? statusFilter;
      const ben =
        overrides && "benefitFilter" in overrides ? overrides.benefitFilter : benefitFilter;
      const ing =
        overrides && "ingredientFilter" in overrides
          ? overrides.ingredientFilter
          : ingredientFilter;
      const pl = overrides?.onlyPlant ?? onlyPlant;
      const sp = overrides?.onlySpiced ?? onlySpiced;
      const pr = overrides?.onlyProtein ?? onlyProtein;
      const ph = overrides?.onlyPhotos ?? onlyPhotos;

      if (cat !== "all" && m.category !== cat) return false;
      if (st !== "all" && m.availability_status !== st) return false;
      if (ben && (m.benefit_scores[ben] ?? 0) < 4) return false;
      if (ing && !m.canonical_ingredients.includes(ing)) return false;
      if (pl && !m.is_plant_based) return false;
      if (sp && !m.has_spices) return false;
      if (pr && !m.is_high_protein) return false;
      if (ph && !m.image) return false;

      if (q) {
        const hay = [
          m.name,
          m.category,
          m.subline,
          m.benefit_summary,
          m.official_claim ?? "",
          m.taste_profile,
          ...m.ingredients,
          ...m.canonical_ingredients,
          ...m.key_nutrients,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    },
    [
      search,
      categoryFilter,
      statusFilter,
      benefitFilter,
      ingredientFilter,
      onlyPlant,
      onlySpiced,
      onlyProtein,
      onlyPhotos,
    ]
  );

  const filteredMenus = useMemo(
    () => dataset.menus.filter((m) => matchesFilters(m)),
    [dataset.menus, matchesFilters]
  );

  const sortedMenus = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filteredMenus].sort((a, b) => {
      if (sortField === "featured") {
        const photoDiff = Number(Boolean(b.image)) - Number(Boolean(a.image));
        if (photoDiff !== 0) return photoDiff;
        const activeDiff =
          Number(b.availability_status === "Active") -
          Number(a.availability_status === "Active");
        if (activeDiff !== 0) return activeDiff;
        return b.total_benefit_score - a.total_benefit_score || a.name.localeCompare(b.name);
      }
      if (sortField === "name") return a.name.localeCompare(b.name) * dir;
      if (sortField === "total") {
        return (
          (a.total_benefit_score - b.total_benefit_score) * dir || a.name.localeCompare(b.name)
        );
      }
      if (sortField === "calories") {
        if (a.calories_250ml === null && b.calories_250ml === null)
          return a.name.localeCompare(b.name);
        if (a.calories_250ml === null) return 1;
        if (b.calories_250ml === null) return -1;
        return (a.calories_250ml - b.calories_250ml) * dir || a.name.localeCompare(b.name);
      }
      const diff = (a.benefit_scores[sortField] ?? 0) - (b.benefit_scores[sortField] ?? 0);
      return diff !== 0 ? diff * dir : b.total_benefit_score - a.total_benefit_score;
    });
  }, [filteredMenus, sortField, sortDir]);

  const sheetFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (benefitFilter ? 1 : 0) +
    (onlyPlant ? 1 : 0) +
    (onlySpiced ? 1 : 0) +
    (onlyProtein ? 1 : 0) +
    (onlyPhotos ? 1 : 0) +
    (sortField !== "featured" ? 1 : 0);

  const activeChips = useMemo(() => {
    const list: Array<{ id: string; label: string; onRemove: () => void; countIfRemoved: number }> =
      [];
    if (search.trim()) {
      list.push({
        id: "search",
        label: `“${search.trim()}”`,
        onRemove: () => setSearch(""),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { search: "" })).length,
      });
    }
    if (categoryFilter !== "all") {
      list.push({
        id: "category",
        label: categoryFilter,
        onRemove: () => setCategoryFilter("all"),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { categoryFilter: "all" }))
          .length,
      });
    }
    if (benefitFilter) {
      list.push({
        id: "benefit",
        label: `${PILLAR_COMPACT[benefitFilter]} 4+`,
        onRemove: () => setBenefitFilter(null),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { benefitFilter: null }))
          .length,
      });
    }
    if (ingredientFilter) {
      list.push({
        id: "ingredient",
        label: ingredientFilter,
        onRemove: () => setIngredientFilter(null),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { ingredientFilter: null }))
          .length,
      });
    }
    if (statusFilter !== "all") {
      list.push({
        id: "status",
        label: statusFilter,
        onRemove: () => setStatusFilter("all"),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { statusFilter: "all" }))
          .length,
      });
    }
    if (onlyPlant) {
      list.push({
        id: "plant",
        label: "Plant-based",
        onRemove: () => setOnlyPlant(false),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { onlyPlant: false }))
          .length,
      });
    }
    if (onlySpiced) {
      list.push({
        id: "spiced",
        label: "Spiced & herbal",
        onRemove: () => setOnlySpiced(false),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { onlySpiced: false }))
          .length,
      });
    }
    if (onlyProtein) {
      list.push({
        id: "protein",
        label: "High protein",
        onRemove: () => setOnlyProtein(false),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { onlyProtein: false }))
          .length,
      });
    }
    if (onlyPhotos) {
      list.push({
        id: "photos",
        label: "With photo",
        onRemove: () => setOnlyPhotos(false),
        countIfRemoved: dataset.menus.filter((m) => matchesFilters(m, { onlyPhotos: false }))
          .length,
      });
    }
    return list;
  }, [
    search,
    categoryFilter,
    benefitFilter,
    ingredientFilter,
    statusFilter,
    onlyPlant,
    onlySpiced,
    onlyProtein,
    onlyPhotos,
    dataset.menus,
    matchesFilters,
  ]);

  const resetAllFilters = useCallback(() => {
    hasInteractedFiltersRef.current = true;
    setSearch("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setBenefitFilter(null);
    setIngredientFilter(null);
    setOnlyPlant(false);
    setOnlySpiced(false);
    setOnlyProtein(false);
    setOnlyPhotos(false);
    setSortField("featured");
    setSortDir("desc");
  }, []);

  const toggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 3) {
          showToast("Compare holds up to 3 drinks.");
          return prev;
        }
        return [...prev, id];
      });
    },
    [showToast]
  );

  const handleSetCompareSlot = useCallback((slotIdx: number, menuId: string | null) => {
    setCompareIds((prev) => {
      const base =
        prev.length > 0 ? [...prev] : ["asian-green", "firey-beat", "chocolate-high-almond"];
      while (base.length <= slotIdx) base.push("");
      base[slotIdx] = menuId ?? "";
      return base.filter(Boolean);
    });
  }, []);

  const detailPool = useMemo(() => {
    if (!detailMenuId) return sortedMenus;
    return sortedMenus.some((m) => m.id === detailMenuId) ? sortedMenus : dataset.menus;
  }, [detailMenuId, sortedMenus, dataset.menus]);

  const detailIndex = detailMenuId ? detailPool.findIndex((m) => m.id === detailMenuId) : -1;
  const detailMenu = detailIndex >= 0 ? detailPool[detailIndex] : null;
  const detailPositionLabel =
    detailIndex >= 0 ? `${detailIndex + 1} / ${detailPool.length}` : undefined;

  const handleStepDetail = useCallback(
    (delta: -1 | 1) => {
      if (detailIndex < 0) return;
      const next = detailPool[detailIndex + delta];
      if (next) setDetailMenuId(next.id);
    },
    [detailIndex, detailPool]
  );

  const handleDownloadJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rejuve-indonesia-menu-verified.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Downloaded JSON (76 menus).");
  }, [dataset, showToast]);

  const handleApplyIngredientFilter = (ing: string) => {
    hasInteractedFiltersRef.current = true;
    setIngredientFilter(ing);
    scrollToSection("collection");
  };

  const menuById = useMemo(() => new Map(dataset.menus.map((m) => [m.id, m])), [dataset.menus]);

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <LayoutGroup>
        <VerticalTopbar
          mode="home"
          reduced={reduced}
          mounted={mounted}
          scrollProgress={smoothScroll}
          activeChapter={activeChapter}
          compareCount={compareIds.length}
          onJumpChapter={(id) => scrollToSection(id)}
          onOpenSearch={() => setCmdOpen(true)}
          onOpenAbout={() => setAboutOpen(true)}
          soundOn={soundOn}
          onToggleSound={() => {
            const next = !soundOn;
            setSoundOn(next);
            setSoundEnabled(next);
          }}
          themeMode={themeMode}
          onSelectTheme={handleSelectTheme}
        />

        <div id="main-shell" className={cx("min-h-dvh", compareIds.length > 0 && "pb-24")}>
          <a
            href="#collection"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-20 focus:z-[70] focus:rounded-pill focus:bg-[#F5F3EE] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#090A09]"
          >
            Skip to shopcase
          </a>

          {/* HERO: 100svh Pure Cinema Obsidian Macro Art */}
          <EditorialHero
            menus={dataset.menus}
            onJumpToCatalog={() => scrollToSection("collection")}
          />

          {/* TWELVE RAW ICONS: Asymmetric Editorial Arch Lookbook & 3D Orbit Wheel */}
          <TwelveIconsStage
            menus={runwayMenus}
            onOpenDetail={(m) => setDetailMenuId(m.id)}
            onSkipToCatalog={() => scrollToSection("collection")}
          />

          {/* COLLECTION: Awwwards Zero-Box Asymmetric Monograph + Grids Archive Ledger */}
          <section
            id="collection"
            aria-label="Complete Re.juve menu collection"
            className="scroll-mt-8 bg-sunken py-20 sm:py-28"
          >
            <div className="mx-auto grid max-w-[1380px] grid-cols-[minmax(0,1fr)] gap-10 px-6 sm:px-10 md:px-18">
              {/* Monumental AUGE/ViV Editorial Masthead + Inline Search + Giant Live Counter */}
              <div className="flex flex-wrap items-end justify-between gap-8">
                <div className="grid gap-3">
                  <h2 className="allo-display text-[clamp(40px,6.4vw,92px)] leading-[0.9] font-black tracking-[-0.048em] text-text">
                    The{" "}
                    <span className="font-normal italic text-muted">cold-pressed</span>
                    <br />
                    collection
                  </h2>
                </div>

                <div className="flex flex-wrap items-end gap-8">
                  {/* Minimal bottom-hairline live filter search */}
                  <div className="flex h-10 w-[230px] items-center gap-2 border-b border-border pb-1 transition-colors focus-within:border-text sm:w-[260px]">
                    <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={2} />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => {
                        hasInteractedFiltersRef.current = true;
                        setSearch(e.target.value);
                      }}
                      placeholder="Filter formula or botanical…"
                      aria-label="Filter collection by name or ingredient"
                      className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-text outline-none placeholder:text-muted/70"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch("")}
                        aria-label="Clear filter text"
                        className="cursor-pointer text-muted hover:text-text"
                      >
                        <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    )}
                  </div>

                  {/* Monumental count fraction */}
                  <div className="flex items-baseline gap-1.5 leading-none">
                    <span className="allo-display text-[clamp(36px,4.2vw,58px)] font-black tracking-[-0.04em] text-text">
                      {String(sortedMenus.length).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-bold text-muted">
                      / {dataset.menus.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* SANTAL 1px Architectural Hairline Category Ruler + View Switcher (ZERO pill soup) */}
              <div className="flex min-w-0 flex-col border-y border-border md:flex-row md:items-center md:justify-between md:gap-4">
                <div
                  role="group"
                  aria-label="Categories"
                  className="flex w-full min-w-0 flex-1 items-center gap-6 overflow-x-auto border-b border-border md:border-b-0"
                >
                  <button
                    type="button"
                    aria-pressed={categoryFilter === "all"}
                    onClick={() => {
                      playSwitch();
                      hasInteractedFiltersRef.current = true;
                      setCategoryFilter("all");
                    }}
                    className={cx(
                      "pressable relative inline-flex h-12 shrink-0 cursor-pointer items-center gap-1.5 text-xs font-bold whitespace-nowrap transition-colors",
                      categoryFilter === "all"
                        ? "text-text"
                        : "text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                    )}
                  >
                    <span>All</span>
                    <span className="opacity-55">{dataset.menus.length}</span>
                    {categoryFilter === "all" && (
                      <motion.span
                        layoutId="collection-cat-underline"
                        transition={reduced ? { duration: 0 } : UI_SPRING}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                      />
                    )}
                  </button>

                  {dataset.categories.map((cat) => {
                    const active = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          playSwitch();
                          hasInteractedFiltersRef.current = true;
                          setCategoryFilter(active ? "all" : cat);
                        }}
                        className={cx(
                          "pressable relative inline-flex h-12 shrink-0 cursor-pointer items-center text-xs font-bold whitespace-nowrap transition-colors",
                          active
                            ? "text-text"
                            : "text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                        )}
                      >
                        <span>{CATEGORY_SHORT[cat] ?? cat}</span>
                        {active && (
                          <motion.span
                            layoutId="collection-cat-underline"
                            transition={reduced ? { duration: 0 } : UI_SPRING}
                            className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 py-2.5 md:justify-end md:py-0">
                  <button
                    type="button"
                    onClick={() => setFilterOpen(true)}
                    className={cx(
                      "pressable inline-flex h-9 cursor-pointer items-center gap-1.5 text-xs font-bold transition-colors",
                      sheetFilterCount > 0
                        ? "text-text"
                        : "text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                    )}
                  >
                    <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Filters</span>
                    {sheetFilterCount > 0 && (
                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-pill bg-primary px-1 text-[11px] font-extrabold text-on-primary">
                        {sheetFilterCount}
                      </span>
                    )}
                  </button>

                  {/* Borderless 3 Purposeful View Modes (Editorial | Index | Waves) */}
                  <div
                    role="radiogroup"
                    aria-label="Collection display"
                    className="inline-flex h-9 items-center gap-1 rounded-pill bg-surface p-0.5"
                  >
                    {(
                      [
                        ["gallery", "Editorial", LayoutGrid],
                        ["index", "Index", List],
                        ["matrix", "Waves", Activity],
                      ] as const
                    ).map(([mode, label, Icon]) => {
                      const active = menuView === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            playSwitch();
                            setMenuView(mode);
                          }}
                          className={cx(
                            "pressable relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-xs font-bold whitespace-nowrap",
                            active
                              ? "text-on-primary"
                              : "text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="collection-view-pill"
                              transition={reduced ? { duration: 0 } : UI_SPRING}
                              className="absolute inset-0 rounded-pill bg-primary"
                            />
                          )}
                          <Icon aria-hidden="true" className="relative h-3.5 w-3.5" strokeWidth={1.75} />
                          <span className="relative hidden sm:inline">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Active removable chips */}
              {activeChips.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeChips.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={chip.onRemove}
                        className="pressable inline-flex h-chip cursor-pointer items-center gap-1.5 rounded-pill bg-surface px-3 text-xs font-semibold text-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover"
                      >
                        <span>{chip.label}</span>
                        <X aria-hidden="true" className="h-3 w-3 text-muted" strokeWidth={2} />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="pressable inline-flex h-chip cursor-pointer items-center gap-1 rounded-pill px-2.5 text-xs font-semibold text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                    >
                      <RotateCcw aria-hidden="true" className="h-3 w-3" strokeWidth={1.75} />
                      <span>Clear all</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Active Collection View */}
              {sortedMenus.length === 0 ? (
                <section className="grid justify-items-start gap-3 rounded-[24px] bg-surface p-6">
                  <h3 className="text-md font-bold text-text">No matching drinks</h3>
                  <div className="flex flex-wrap gap-2">
                    {activeChips.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={chip.onRemove}
                        className="pressable inline-flex h-control-sm cursor-pointer items-center gap-2 rounded-pill bg-sunken px-3.5 text-xs font-semibold text-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover"
                      >
                        <span>Remove {chip.label}</span>
                        <span className="text-muted">({chip.countIfRemoved})</span>
                        <X aria-hidden="true" className="h-3.5 w-3.5 text-muted" strokeWidth={1.75} />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill bg-primary px-4 text-xs font-semibold text-on-primary"
                  >
                    <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Clear all filters</span>
                  </button>
                </section>
              ) : menuView === "index" ? (
                <HoverRevealIndex
                  menus={sortedMenus}
                  compareIds={compareIds}
                  onToggleCompare={toggleCompare}
                />
              ) : menuView === "matrix" ? (
                <MatrixView
                  menus={filteredMenus}
                  pillars={dataset.benefit_pillars}
                  onOpenDetail={(m) => setDetailMenuId(m.id)}
                />
              ) : (
                <CollectionEditorialView
                  menus={sortedMenus}
                  compareIds={compareIds}
                  animateEntry={!hasInteractedFiltersRef.current}
                  onOpenDetail={(m) => setDetailMenuId(m.id)}
                  onToggleCompare={toggleCompare}
                  onSelectIngredient={(canon) => {
                    hasInteractedFiltersRef.current = true;
                    setIngredientFilter(canon);
                  }}
                />
              )}
            </div>
          </section>

          {/* COMPARE: Revamped Complex 60fps Harmonic Interference Bottle Duel */}
          <section
            id="compare"
            aria-label="Head-to-head formula comparison studio"
            className="scroll-mt-8 bg-surface-hover/55 py-20 sm:py-28"
          >
            <div className="mx-auto grid max-w-[1380px] grid-cols-[minmax(0,1fr)] gap-8 px-6 sm:px-10 md:px-18">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="allo-display text-[clamp(36px,5.2vw,72px)] leading-[0.92] font-black tracking-[-0.045em] text-text">
                  Compare{" "}
                  <span className="font-normal italic text-muted">formulas</span>
                </h2>
                <span className="text-xs font-bold text-muted">
                  Head-to-head harmonic analysis
                </span>
              </div>

              <CompareView
                allMenus={dataset.menus}
                pillars={dataset.benefit_pillars}
                compareIds={compareIds}
                onSetSlot={handleSetCompareSlot}
                onResetCompare={() => setCompareIds([])}
                onOpenDetail={(m) => setDetailMenuId(m.id)}
              />
            </div>
          </section>

          {/* ATLAS: Revamped Obsidian Botanical Observatory */}
          <BotanicalAtlas
            dataset={dataset}
            onOpenDetail={(m) => setDetailMenuId(m.id)}
            onFilterIngredient={handleApplyIngredientFilter}
            onFilterCategoryPillar={(cat, pillar) => {
              hasInteractedFiltersRef.current = true;
              setCategoryFilter(cat);
              if (pillar) {
                setBenefitFilter(pillar);
                setSortField(pillar);
                setSortDir("desc");
              }
              scrollToSection("collection");
            }}
          />

          {/* Sculptural Obsidian Closing Footer */}
          <footer className="border-t border-white/10 bg-[#090A09] py-16 text-[#F5F3EE]">
            <div className="mx-auto flex max-w-[1380px] flex-wrap items-end justify-between gap-6 px-6 sm:px-10 md:px-18">
              <div className="grid gap-2.5">
                <div className="allo-brand text-[clamp(28px,4.5vw,56px)] leading-[0.95] font-black tracking-[-0.04em] text-[#F5F3EE]">
                  the side : rejuve menu lab
                </div>
                <p className="text-sm font-medium text-[#F5F3EE]/68">
                  presented with love by semesta satu sembilan ❤️
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAboutOpen(true)}
                  className="pressable inline-flex h-10 cursor-pointer items-center rounded-pill bg-white/10 px-4 text-xs font-bold text-[#F5F3EE] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
                >
                  Data &amp; sources
                </button>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="pressable inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-pill bg-[#F5F3EE] px-4 text-xs font-bold text-[#090A09] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white"
                >
                  <span>Back to top</span>
                  <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>
            </div>
          </footer>
        </div>

        {/* Floating Compare Tray */}
        <AnimatePresence>
          {compareIds.length > 0 && (
            <motion.aside
              aria-label="Compare tray"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
              transition={{ duration: reduced ? 0.1 : 0.2, ease: EASE_OUT }}
              style={{ backgroundColor: "var(--surface)" }}
              className="fixed inset-x-0 bottom-4 z-40 mx-auto w-[calc(100%-24px)] max-w-[740px] rounded-floating bg-surface px-4 py-3 shadow-floating"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {compareIds.map((id) => {
                    const m = menuById.get(id);
                    if (!m) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleCompare(id)}
                        className="pressable inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-pill bg-sunken px-3 text-xs font-bold text-text"
                      >
                        <span>{m.name}</span>
                        <X aria-hidden="true" className="h-3 w-3 text-muted" strokeWidth={2} />
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCompareIds([])}
                    className="pressable inline-flex h-control-sm cursor-pointer items-center rounded-pill bg-sunken px-3 text-xs font-bold text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-text"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("compare")}
                    className="pressable inline-flex h-control-sm cursor-pointer items-center rounded-pill bg-primary px-4 text-xs font-bold text-on-primary"
                  >
                    Compare ({compareIds.length}/3)
                  </button>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Subtle status toast */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              className={cx(
                "fixed right-4 z-50 rounded-pill bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-floating",
                compareIds.length > 0 ? "bottom-24" : "bottom-5"
              )}
            >
              {toastMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Slide-over Filter Sheet */}
        <FilterSheet
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          resultCount={sortedMenus.length}
          pillars={dataset.benefit_pillars}
          statusFilter={statusFilter}
          onStatusChange={(v) => {
            hasInteractedFiltersRef.current = true;
            setStatusFilter(v);
          }}
          benefitFilter={benefitFilter}
          onBenefitChange={(v) => {
            hasInteractedFiltersRef.current = true;
            setBenefitFilter(v);
          }}
          onlyPlant={onlyPlant}
          onTogglePlant={() => {
            hasInteractedFiltersRef.current = true;
            setOnlyPlant((v) => !v);
          }}
          onlySpiced={onlySpiced}
          onToggleSpiced={() => {
            hasInteractedFiltersRef.current = true;
            setOnlySpiced((v) => !v);
          }}
          onlyProtein={onlyProtein}
          onToggleProtein={() => {
            hasInteractedFiltersRef.current = true;
            setOnlyProtein((v) => !v);
          }}
          onlyPhotos={onlyPhotos}
          onTogglePhotos={() => {
            hasInteractedFiltersRef.current = true;
            setOnlyPhotos((v) => !v);
          }}
          sortField={sortField}
          sortDir={sortDir}
          onSortFieldChange={(v) => {
            setSortField(v);
            setSortDir(v === "name" ? "asc" : "desc");
          }}
          onToggleSortDir={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
          onResetAll={resetAllFilters}
          activeCount={activeChips.length + (sortField !== "featured" ? 1 : 0)}
        />

        {/* Quiet About & Sources Dialog */}
        <AboutDialog
          open={aboutOpen}
          onClose={() => setAboutOpen(false)}
          totalMenus={dataset.metadata.total_menus}
          photoCount={dataset.metadata.photos_downloaded ?? 0}
          ingredientCount={dataset.metadata.unique_ingredients_tracked}
          onDownloadJson={handleDownloadJson}
        />

        {/* Command Palette */}
        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          menus={dataset.menus}
          ingredients={dataset.top_ingredients}
          themeMode={themeMode}
          onSelectMenu={(m) => setDetailMenuId(m.id)}
          onSelectIngredient={handleApplyIngredientFilter}
          onSwitchTab={(tab) => {
            if (tab === "menus") scrollToSection("collection");
            else if (tab === "insights") scrollToSection("atlas");
            else scrollToSection("compare");
          }}
          onToggleTheme={handleToggleLightDark}
          onDownloadJson={handleDownloadJson}
        />

        {/* Quick Peek Detail Dialog */}
        <MenuDetailDialog
          menu={detailMenu}
          pillars={dataset.benefit_pillars}
          compareIds={compareIds}
          positionLabel={detailPositionLabel}
          hasPrev={detailIndex > 0}
          hasNext={detailIndex >= 0 && detailIndex < detailPool.length - 1}
          onStep={handleStepDetail}
          onClose={() => setDetailMenuId(null)}
          onToggleCompare={toggleCompare}
          onFilterIngredient={handleApplyIngredientFilter}
        />
      </LayoutGroup>
    </MotionConfig>
  );
}
