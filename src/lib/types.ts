export type AvailabilityStatus = "Active" | "Seasonal / limited" | "Archive / legacy";

export type BenefitPillarKey =
  | "Immunity & antioxidants"
  | "Digestion & detox"
  | "Skin & eye health"
  | "Energy & muscle recovery"
  | "Heart & blood circulation"
  | "Hydration & electrolytes"
  | "Anti-inflammatory & respiratory"
  | "Metabolism & weight balance";

export interface BenefitPillar {
  key: BenefitPillarKey;
  short: string;
  color: string;
  description: string;
  strong_count: number;
  primary_count: number;
  avg_score: number;
  top_menu_ids: string[];
}

export interface MenuImageAsset {
  menu_name: string;
  local_path: string;
  width: number;
  height: number;
  bytes: number;
  match_score: number;
  source_title: string;
  source_handle: string;
  source_url: string;
}

export interface RejuveMenu {
  id: string;
  name: string;
  category: string;
  subline: string;
  availability_status: AvailabilityStatus;
  ingredients: string[];
  canonical_ingredients: string[];
  key_nutrients: string[];
  benefit_summary: string;
  official_claim: string | null;
  ingredient_notes: string;
  benefit_tags: BenefitPillarKey[];
  benefit_scores: Record<BenefitPillarKey, number>;
  sizes_ml: number[] | null;
  calories_250ml: number | null;
  taste_profile: string;
  drink_color: string;
  sources: string[];
  is_plant_based: boolean;
  has_spices: boolean;
  is_high_protein: boolean;
  top_benefit: BenefitPillarKey;
  total_benefit_score: number;
  image?: MenuImageAsset | null;
}

export interface IngredientStat {
  name: string;
  menu_count: number;
  menu_ids: string[];
  categories: Record<string, number>;
  top_benefits: { pillar: BenefitPillarKey; weight: number }[];
}

export interface RejuveDataset {
  metadata: {
    brand: string;
    official_site: string;
    total_menus: number;
    total_categories: number;
    total_benefit_pillars: number;
    unique_ingredients_tracked: number;
    category_counts: Record<string, number>;
    availability_counts: Record<string, number>;
    methodology_note: string;
    verified_calories_count: number;
    photos_downloaded?: number;
  };
  categories: string[];
  benefit_pillars: BenefitPillar[];
  category_benefit_averages: Record<string, Record<BenefitPillarKey, number>>;
  top_ingredients: IngredientStat[];
  menus: RejuveMenu[];
}
