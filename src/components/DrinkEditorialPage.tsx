"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MotionConfig, motion, useScroll, useTransform } from "motion/react";
import { ArrowUp, ArrowUpRight, ExternalLink } from "lucide-react";
import { KineticAlloTitle } from "@/components/KineticAlloTitle";
import { VerticalTopbar } from "@/components/VerticalTopbar";
import { MorphingRadar } from "@/components/charts/MorphingRadar";
import { BottlePhoto } from "@/components/ui/BottlePhoto";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { PILLAR_COLOR, PILLAR_COMPACT } from "@/lib/constants";
import { applyTheme, readStoredTheme, type ThemeMode } from "@/lib/theme";
import { playSwitch, readSoundEnabled, setSoundEnabled } from "@/lib/sound";
import type { BenefitPillar, BenefitPillarKey, RejuveMenu } from "@/lib/types";

interface DrinkEditorialPageProps {
  menu: RejuveMenu;
  pillars: BenefitPillar[];
  similar: RejuveMenu[];
  prevMenu: { id: string; name: string } | null;
  nextMenu: { id: string; name: string } | null;
  rankIndex: number;
  totalMenus: number;
}

function pickEditorialBackdrop(menu: RejuveMenu): string {
  const hay = `${menu.category} ${menu.subline} ${menu.ingredients.join(" ")}`.toLowerCase();
  if (
    menu.category === "Plant-Based Milk" ||
    menu.category === "Cold-Pressed Coffee" ||
    menu.category === "Smoothies" ||
    hay.includes("almond") ||
    hay.includes("cacao") ||
    hay.includes("coffee") ||
    hay.includes("oat")
  ) {
    return "/images/editorial/hero-cacao.jpg";
  }
  if (
    menu.subline.toLowerCase().includes("green") ||
    menu.name.toLowerCase().includes("green") ||
    hay.includes("spinach") ||
    hay.includes("kale") ||
    hay.includes("celery")
  ) {
    return "/images/editorial/hero-emerald.jpg";
  }
  if (
    hay.includes("beet") ||
    hay.includes("watermelon") ||
    hay.includes("strawberry") ||
    hay.includes("berry") ||
    hay.includes("red")
  ) {
    return "/images/editorial/hero-ruby.jpg";
  }
  if (
    menu.category === "Wellness SHOTs" ||
    hay.includes("turmeric") ||
    hay.includes("ginger") ||
    hay.includes("orange") ||
    hay.includes("carrot") ||
    hay.includes("pineapple") ||
    hay.includes("kencur")
  ) {
    return "/images/editorial/hero-golden.jpg";
  }
  return "/images/editorial/hero-emerald.jpg";
}

/* Dedicated /drink/[id] Full-Bleed Obsidian & Seamless Alabaster Editorial Page */
export function DrinkEditorialPage({
  menu,
  pillars,
  similar,
  prevMenu,
  nextMenu,
  rankIndex,
  totalMenus,
}: DrinkEditorialPageProps) {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const heroRef = useRef<HTMLElement>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>("system");
  const [soundOn, setSoundOn] = useState(false);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const bottleY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const bottleScale = useTransform(scrollYProgress, [0, 1], [1, 0.93]);
  const bgY = useTransform(scrollYProgress, [0, 1], [0, 56]);

  useEffect(() => {
    setThemeMode(readStoredTheme());
    setSoundOn(readSoundEnabled());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowLeft" && prevMenu) {
        playSwitch();
        router.push(`/drink/${prevMenu.id}`);
      } else if (e.key === "ArrowRight" && nextMenu) {
        playSwitch();
        router.push(`/drink/${nextMenu.id}`);
      } else if (e.key === "Escape") {
        router.push("/");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prevMenu, nextMenu, router]);

  const toggleTheme = () => {
    const next: ThemeMode = themeMode === "dark" ? "light" : "dark";
    setThemeMode(next);
    applyTheme(next);
    playSwitch();
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  };

  const backdrop = pickEditorialBackdrop(menu);
  const sortedScores = (
    Object.entries(menu.benefit_scores) as Array<[BenefitPillarKey, number]>
  ).sort((a, b) => b[1] - a[1]);

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <VerticalTopbar
        mode="detail"
        reduced={reduced}
        prevMenu={prevMenu}
        nextMenu={nextMenu}
        rankLabel={`${String(rankIndex).padStart(2, "0")} / ${totalMenus}`}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        themeMode={themeMode}
        onToggleThemeQuick={toggleTheme}
      />

      <div className="min-h-dvh bg-sunken">
        {/* Full-Bleed Obsidian Macro Photography Hero — Zero Ornaments */}
        <section
          ref={heroRef}
          className="relative overflow-hidden bg-[#090A09] pb-12 text-[#F5F3EE] sm:pb-16 rail:pt-16 bar:pt-[calc(88px_+_var(--safe-t))]"
        >
          <motion.div
            aria-hidden="true"
            style={reduced ? undefined : { y: bgY, scale: 1.06 }}
            className="pointer-events-none absolute inset-0"
          >
            <img
              src={backdrop}
              alt=""
              loading="eager"
              className="h-full w-full object-cover object-center opacity-75"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(95deg, rgba(9,10,9,0.92) 0%, rgba(9,10,9,0.72) 48%, rgba(9,10,9,0.35) 100%)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(9,10,9,0.38) 0%, rgba(9,10,9,0) 30%, rgba(9,10,9,0.94) 100%)",
              }}
            />
          </motion.div>

          <div className="relative z-10 mx-auto grid max-w-[1380px] grid-cols-[minmax(0,1fr)] items-center gap-7 px-5 sm:gap-10 sm:px-10 rail:pl-24 lg:grid-cols-[310px_minmax(0,1fr)]">
            {/* Borderless studio bottle plinth */}
            <motion.div
              style={reduced ? undefined : { y: bottleY, scale: bottleScale }}
              className="mx-auto w-full max-w-[200px] sm:max-w-[300px]"
            >
              {menu.image ? (
                <div className="aspect-square w-full overflow-hidden rounded-[26px] bg-[#EFECE4] p-4 shadow-[0_32px_64px_-20px_rgba(0,0,0,0.85)]">
                  <img
                    src={menu.image.local_path}
                    alt=""
                    width={640}
                    height={640}
                    loading="eager"
                    className="bottle-cutout h-full w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-[28px] bg-[#141514] p-6 text-center">
                  <span className="text-4xl font-black tracking-tight text-[#F5F3EE]/25">
                    {menu.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-xs font-semibold text-[#F5F3EE]/55">{menu.category}</span>
                </div>
              )}
            </motion.div>

            {/* Editorial bottle headline & facts */}
            <div className="grid min-w-0 gap-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#F5F3EE]/75">
                <span>{menu.category}</span>
                <span>{menu.subline}</span>
                <span>{menu.availability_status}</span>
              </div>

              <KineticAlloTitle
                text={menu.name}
                as="h1"
                className="text-[clamp(38px,6vw,88px)] leading-[0.94] font-black tracking-[-0.045em] text-[#F5F3EE]"
              />

              <p className="max-w-[54ch] text-base leading-relaxed text-[#F5F3EE]/82">
                {menu.benefit_summary}
              </p>

              {/* Borderless verified metrics strip */}
              <div className="flex flex-wrap gap-x-7 gap-y-4 py-2 sm:gap-8">
                <div>
                  <div className="text-xs font-semibold text-[#F5F3EE]/65">Benefit index</div>
                  <div className="text-num font-extrabold text-[#F5F3EE]">
                    {menu.total_benefit_score} / 40
                  </div>
                </div>
                {menu.calories_250ml !== null && (
                  <div>
                    <div className="text-xs font-semibold text-[#F5F3EE]/65">Calories (250 ml)</div>
                    <div className="text-num font-extrabold text-[#F5F3EE]">
                      {menu.calories_250ml}{" "}
                      <span className="text-xs font-normal text-[#F5F3EE]/60">kcal</span>
                    </div>
                  </div>
                )}
                {menu.sizes_ml && (
                  <div>
                    <div className="text-xs font-semibold text-[#F5F3EE]/65">Sizes</div>
                    <div className="text-sm font-bold text-[#F5F3EE]">
                      {menu.sizes_ml.join(", ")} ml
                    </div>
                  </div>
                )}
                <div>
                  <div className="text-xs font-semibold text-[#F5F3EE]/65">Profile</div>
                  <div className="text-sm font-bold text-[#F5F3EE]">
                    {[
                      menu.is_plant_based ? "Plant-based" : "Contains dairy / whey",
                      menu.has_spices ? "spiced" : null,
                      menu.is_high_protein ? "high protein" : null,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {menu.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="inline-flex h-7 items-center rounded-pill bg-white/10 px-3 text-xs font-semibold text-[#F5F3EE]"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Borderless Alabaster Editorial Dossier */}
        <main className="mx-auto grid max-w-[1340px] grid-cols-[minmax(0,1fr)] gap-4 px-4 py-6 sm:gap-6 sm:px-10 sm:py-12">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-6 lg:grid-cols-2">
            <section className="grid gap-5 rounded-[26px] bg-surface p-5 sm:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-text">Benefit profile</h2>
                <span className="text-xs font-bold text-muted">{menu.total_benefit_score} / 40</span>
              </div>

              <MorphingRadar
                pillars={pillars}
                series={[{ menu, color: PILLAR_COLOR[menu.top_benefit] ?? "var(--chart-1)" }]}
                size={300}
                ariaLabel={`${menu.name} eight-axis benefit radar`}
              />

              <div className="grid gap-2 pt-2">
                {sortedScores.map(([key, score]) => (
                  <div
                    key={key}
                    className="grid grid-cols-[84px_minmax(0,1fr)_30px] sm:grid-cols-[120px_minmax(0,1fr)_30px] items-center gap-2.5 text-xs"
                  >
                    <span className="truncate font-semibold text-text">
                      {PILLAR_COMPACT[key]}
                    </span>
                    <span
                      aria-hidden="true"
                      className="relative block h-1.5 w-full overflow-hidden rounded-pill bg-sunken"
                    >
                      <span
                        className="absolute inset-y-0 left-0 rounded-pill bg-chart-1"
                        style={{ width: `${(score / 5) * 100}%` }}
                      />
                    </span>
                    <span className="text-right font-bold text-muted">{score}/5</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid content-start gap-6 rounded-[26px] bg-surface p-5 sm:p-8">
              <div>
                <h2 className="mb-2.5 text-xs font-bold text-muted">Key nutrients</h2>
                <div className="flex flex-wrap gap-2">
                  {menu.key_nutrients.map((kn) => (
                    <span
                      key={kn}
                      className="inline-flex min-h-7 items-center rounded-pill bg-sunken px-3 py-1 text-xs font-semibold text-text"
                    >
                      {kn}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="mb-1 text-xs font-bold text-muted">Taste</h2>
                <p className="text-base text-text">{menu.taste_profile}</p>
              </div>

              {menu.official_claim && (
                <div>
                  <h2 className="mb-1 text-xs font-bold text-muted">Official Re.juve claim</h2>
                  <p className="text-base text-text">{menu.official_claim}</p>
                </div>
              )}

              <div>
                <h2 className="mb-1 text-xs font-bold text-muted">Nutrition context</h2>
                <p className="text-sm leading-relaxed text-muted">{menu.ingredient_notes}</p>
              </div>

              {menu.image?.source_url && (
                <div className="pt-2 text-xs">
                  <a
                    href={menu.image.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-control-sm items-center gap-1 font-bold text-text underline underline-offset-4"
                  >
                    <span>View product on rejuve.co.id</span>
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
                  </a>
                </div>
              )}
            </section>
          </div>

          {similar.length > 0 && (
            <section className="grid gap-5 rounded-[26px] bg-surface p-5 sm:p-8">
              <h2 className="text-lg font-extrabold text-text">Similar formulas</h2>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {similar.map((s) => (
                  <Link
                    key={s.id}
                    href={`/drink/${s.id}`}
                    className="pressable flex min-w-0 items-center gap-3 rounded-[18px] bg-sunken p-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-border"
                  >
                    <BottlePhoto menu={s} size="compact" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-extrabold text-text">{s.name}</div>
                      <div className="truncate text-xs text-muted">
                        {s.category} ({s.total_benefit_score}/40)
                      </div>
                    </div>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-muted"
                      strokeWidth={2}
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </main>

        {/* Matching Footer */}
        <footer className="bg-[#090A09] pt-14 pb-[calc(56px_+_var(--safe-b))] text-[#F5F3EE]">
          <div className="mx-auto flex max-w-[1340px] flex-wrap items-end justify-between gap-6 px-5 sm:px-10">
            <div className="grid gap-2">
              <Link
                href="/"
                className="allo-brand text-[clamp(24px,4vw,44px)] leading-none font-black tracking-[-0.04em] text-[#F5F3EE]"
              >
                the side : rejuve menu lab
              </Link>
              <p className="text-sm font-medium text-[#F5F3EE]/68">
                presented with love by semesta satu sembilan ❤️
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="pressable inline-flex h-control cursor-pointer items-center gap-1.5 rounded-pill bg-[#F5F3EE] px-4 text-xs font-bold text-[#090A09] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white"
            >
              <span>Back to top</span>
              <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
