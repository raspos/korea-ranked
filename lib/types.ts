export type ComparisonGroup = "WORLD" | "OECD" | "G20" | "ASIA" | "EUROPE";

export type IndicatorDirection =
  | "desc_positive"
  | "asc_positive"
  | "desc_neutral"
  | "desc_caution";

export type DataNature =
  | "official_statistic"
  | "official_index"
  | "computed_from_official";

export interface CountryMeta {
  country_code: string;
  iso2: string;
  country_name_ko: string;
  country_name_en: string;
  flag: string;
  region: string;
  region_id: string;
  continent: string;
  income_group: string;
  income_id: string;
  oecd_member: boolean;
  g20_member: boolean;
  capital: string;
  longitude: string;
  latitude: string;
}

export interface CategoryMeta {
  id: string;
  code: string;
  name_ko: string;
  name_en: string;
  icon: string;
  desc: string;
}

export interface RankingEntry {
  country_code: string;
  rank: number;
  value: number;
  total_countries: number;
}

export interface NeighborSummary {
  country_code: string;
  country_name_ko: string;
  flag: string;
  rank: number;
  value: number;
}

export interface KoreaSummary {
  value: number;
  world_rank: number;
  world_total: number;
  world_percentile: number;
  oecd_rank: number | null;
  oecd_total: number | null;
  g20_rank: number | null;
  g20_total: number | null;
  asia_rank: number | null;
  asia_total: number | null;
  above_world: NeighborSummary | null;
  below_world: NeighborSummary | null;
  above_oecd: NeighborSummary | null;
  below_oecd: NeighborSummary | null;
}

export interface IndicatorStory {
  headline: string;
  summary: string;
  historical_context: string;
  comparison_note: string;
  interpretation: string;
  limitations: string;
  related_indicators: string[];
}

export interface KoreaHistoryPoint {
  year: number;
  value: number;
  world_rank: number;
  world_total: number;
  oecd_rank: number | null;
  oecd_total: number | null;
  top1_code: string | null;
  top1_value: number | null;
}

export interface CountryTrajectoryPoint {
  year: number;
  value: number;
  world_rank: number;
  world_total: number;
}

export interface HistoricalSnapshot {
  year: number;
  total_countries: number;
  entries: RankingEntry[];
}

export interface IndicatorBundle {
  indicator_id: string;
  wb_code: string;
  indicator_name_ko: string;
  indicator_name_en: string;
  category: string;
  category_ko: string;
  unit: string;
  decimals: number;
  source: string;
  source_url: string;
  methodology_url: string;
  direction: IndicatorDirection;
  direction_label: string;
  ranking_scope: "WORLD" | "OECD";
  data_nature: DataNature;
  description: string;
  first_available_year: number;
  last_available_year: number;
  reference_year: number;
  retrieved_at: string;
  korea_summary: KoreaSummary;
  top1: {
    country_code: string;
    country_name_ko: string;
    flag: string;
    value: number;
  } | null;
  story: IndicatorStory;
  rankings: Record<ComparisonGroup, RankingEntry[]>;
  latest_values: Record<string, number>;
  korea_history: KoreaHistoryPoint[];
  country_trajectories: Record<string, CountryTrajectoryPoint[]>;
  historical_snapshots: Record<string, HistoricalSnapshot>;
}

export interface QuizQuestion {
  id: string;
  category: string;
  difficulty: "basic" | "expert";
  indicator_id: string;
  reference_year: number;
  comparison_group: string;
  source: string;
  question: string;
  options: string[];
  answer_index: number;
  korea_rank: number | null;
  korea_total: number | null;
  korea_value: number;
  unit: string;
  explanation: string;
}

export interface KoreaRankedDatabase {
  metadata: {
    project_name_ko: string;
    project_name_en: string;
    generated_at: string;
    total_indicators: number;
    total_countries: number;
    total_quizzes: number;
    ranking_method: string;
  };
  categories: CategoryMeta[];
  countries: Record<string, CountryMeta>;
  indicators: IndicatorBundle[];
  quizzes: QuizQuestion[];
}
