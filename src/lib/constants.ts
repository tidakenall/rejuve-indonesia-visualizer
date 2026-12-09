import type { BenefitPillarKey } from "./types";

/* Fixed-order ui-satung dataviz tokens (--chart-1..6, 7th graphite, 8th teal). Never cycled. */
export const CATEGORY_COLOR: Record<string, string> = {
  "Cold-Pressed Juice": "var(--chart-1)",
  "Cold-Pressed Elixirs": "var(--chart-2)",
  "Wellness SHOTs": "var(--chart-3)",
  Smoothies: "var(--chart-4)",
  "Plant-Based Milk": "var(--chart-5)",
  "Cold-Pressed Coffee": "var(--chart-6)",
  "Healthy Snacks": "var(--chart-7)",
};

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

export const FUNCTIONAL_HIGHLIGHTS = [
  "Fresh ginger",
  "Fresh turmeric",
  "Organic beetroot",
  "Organic spinach",
  "Organic carrot",
  "Organic celery stalk",
  "Organic kale",
  "Almonds",
  "Whole oats",
  "Whey protein",
  "Soursop (sirsak)",
  "Crystal guava",
  "Coconut water",
  "Chia seeds",
  "Fresh kencur (aromatic ginger)",
  "Fresh temulawak (Javanese turmeric)",
];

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

export const SPOTLIGHT_KEYWORDS: Record<string, string> = {
  "asian-green": "Green",
  "firey-beat": "Beet",
  "u-glw": "Glow",
  "tropic-chia": "Chia",
  "crush-watermelon": "Melon",
  "turmeric-ginger-shot": "Jamu",
  "beat-that": "Ruby",
  "tropic-orange": "Citrus",
  "green-glory": "Leaf",
  copacabana: "Tropic",
  "chocolate-high-almond": "Cacao",
  "almond-milk": "Almond",
};

export const GOAL_PRESETS: Array<{
  id: string;
  label: string;
  pillars: BenefitPillarKey[];
  plantOnly?: boolean;
  spicedOnly?: boolean;
  proteinOnly?: boolean;
}> = [
  {
    id: "immunity-recovery",
    label: "Daily immunity & recovery",
    pillars: ["Immunity & antioxidants", "Anti-inflammatory & respiratory"],
  },
  {
    id: "skin-glow",
    label: "Skin glow from within",
    pillars: ["Skin & eye health", "Immunity & antioxidants"],
  },
  {
    id: "post-workout",
    label: "Post-workout protein",
    pillars: ["Energy & muscle recovery", "Digestion & detox"],
    proteinOnly: true,
  },
  {
    id: "morning-detox",
    label: "Morning digestion & detox",
    pillars: ["Digestion & detox", "Metabolism & weight balance"],
    plantOnly: true,
  },
  {
    id: "hot-hydration",
    label: "Hot-weather hydration",
    pillars: ["Hydration & electrolytes", "Energy & muscle recovery"],
    plantOnly: true,
  },
  {
    id: "plant-heart",
    label: "Plant-based heart health",
    pillars: ["Heart & blood circulation", "Digestion & detox"],
    plantOnly: true,
  },
];

/* ui-satung crisp spring curves (no bounce/overshoot on UI state) */
export const UI_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 38,
  mass: 0.75,
};

export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
