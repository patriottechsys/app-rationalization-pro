// What-If simulator: types for /api/portfolios/:id/whatif/* (src/rationalization/whatif_engine.py).
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "@/lib/http";

export type ScenarioMetrics = {
  total_apps: number;
  total_cost: number;
  avg_health: number;
  avg_value: number;
  avg_security: number;
  risk_score: number;
  total_redundancy_count: number;
};

export type ScenarioImpact = Record<
  "apps_change" | "apps_change_pct" | "cost_change" | "cost_change_pct" | "health_change" | "health_change_pct" | "value_change" | "value_change_pct" | "security_change" | "security_change_pct" | "risk_change" | "risk_change_pct",
  number
>;

export type ScenarioStep = {
  type: "retire" | "modernize" | "consolidate";
  apps?: string[];
  app_groups?: string[][];
  health_improvement?: number;
  cost_reduction?: number;
};

export type RecommendedScenario = Omit<ScenarioStep, "type"> & {
  type: ScenarioStep["type"] | "combined";
  name: string;
  description: string;
  scenarios?: ScenarioStep[];
  estimated_savings?: number;
  estimated_cost?: number;
};

export type WhatIfOverview = { baseline: ScenarioMetrics; recommended_scenarios: RecommendedScenario[] };

/** Per-type extras; each scenario type fills a different subset. */
export type ScenarioDetails = Partial<{
  cost_savings: number;
  annual_savings: number;
  total_annual_savings: number;
  one_time_cost: number;
  total_one_time_cost: number;
  net_first_year_impact: number;
  roi_percentage: number;
  actions_summary: string[];
  retired_apps: { name: string; cost: number }[];
  modernized_apps: { name: string; original_health: number; new_health: number }[];
  eliminated_apps: string[];
}>;

export type ScenarioResult = {
  scenario_type: "retirement" | "modernization" | "consolidation" | "combined";
  apps_affected: string[];
  baseline: ScenarioMetrics;
  new_state: ScenarioMetrics;
  impact: ScenarioImpact;
  details: ScenarioDetails;
};

const enc = encodeURIComponent;
export const whatifPath = (id: string) => `/api/portfolios/${enc(id)}/whatif/scenarios`;
export const simulatePath = (id: string) => `/api/portfolios/${enc(id)}/whatif/simulate`;

export const whatifQuery = (id: string) =>
  queryOptions({ queryKey: ["portfolios", id, "whatif"], queryFn: ({ signal }) => getJson<WhatIfOverview>(whatifPath(id), signal) });
