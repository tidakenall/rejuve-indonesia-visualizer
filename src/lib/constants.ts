import type { BenefitPillarKey } from "./types";

/* Fixed-order ui-satung dataviz tokens (--chart-1..6, 7th graphite, 8th teal). Never cycled. */
export const PILLAR_COLOR: Record<BenefitPillarKey, string> = {
  "Immunity & antioxidants": "var(--chart-1)",
  "Digestion & detox": "var(--chart-2)",
  "Skin & eye health": "var(--chart-3)",
  "Energy & muscle recovery": "var(--chart-4)",
  "Heart & blood circulation": "var(--chart-5)",
  "Hydration & electrolytes": "var(--chart-6)",
  "Anti-inflammatory & respiratory": "var(--chart-7)",
  "Metabolism & weight balance": "var(--chart-8)",
};

/* Direct hex equivalents for Canvas2D / SVG fills on dark obsidian instruments. */
export const PILLAR_HEX = [
  "#4B94EB",
  "#EB6834",
  "#20B480",
  "#EDA100",
  "#E87BA4",
  "#9085E9",
  "#9CA3AF",
  "#5CAEB3",
] as const;

export const PILLAR_COMPACT: Record<BenefitPillarKey, string> = {
  "Immunity & antioxidants": "Immunity",
  "Digestion & detox": "Digestion",
  "Skin & eye health": "Skin & eyes",
  "Energy & muscle recovery": "Energy",
  "Heart & blood circulation": "Heart",
  "Hydration & electrolytes": "Hydration",
  "Anti-inflammatory & respiratory": "Anti-infl.",
  "Metabolism & weight balance": "Metabolism",
};

export const CATEGORY_SHORT: Record<string, string> = {
  "Cold-Pressed Juice": "Juice",
  "Cold-Pressed Elixirs": "Elixirs",
  "Wellness SHOTs": "SHOTs",
  Smoothies: "Smoothies",
  "Plant-Based Milk": "Plant Milk",
  "Cold-Pressed Coffee": "Coffee",
  "Healthy Snacks": "Snacks",
};

/* Curated 12-bottle studio lineup (all verified local rejuve.co.id studio photography) */
export const SPOTLIGHT_MENU_IDS = [
  "asian-green",
  "firey-beat",
  "u-glw",
  "tropic-chia",
  "crush-watermelon",
  "turmeric-ginger-shot",
  "beat-that",
  "tropic-orange",
  "green-glory",
  "copacabana",
  "chocolate-high-almond",
  "almond-milk",
] as const;

/* ui-satung crisp spring curves (no bounce/overshoot on UI state) */
export const UI_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 38,
  mass: 0.75,
};

export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
