// API response types (shape of to_dict() in src/database/models.py).

export type TimeCategory = "Invest" | "Tolerate" | "Migrate" | "Eliminate";

export type Portfolio = {
  id: string;
  name: string;
  organization: string | null;
  description: string | null;
  total_applications: number;
  total_cost: number;
  average_score: number | null;
  time_distribution: Record<string, number>;
  updated_at: string | null;
};

export type Application = {
  id: string;
  name: string;
  department: string | null;
  vendor: string | null;
  category: string | null;
  description?: string | null;
  redundancy?: number;
  business_value: number;
  tech_health: number;
  security: number;
  strategic_fit: number;
  cost: number;
  usage: number;
  data_sensitivity: string | null;
  compliance_requirements: string[] | null;
  composite_score: number | null;
  time_category: TimeCategory | null;
  time_rationale: string | null;
  time_bv_score: number | null;
  time_tq_score: number | null;
  recommendation: string | null;
  recommendation_rationale: string | null;
};
