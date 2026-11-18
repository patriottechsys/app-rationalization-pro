import { queryOptions } from "@tanstack/react-query";
import { postJson } from "@/lib/http";

// Shape of OptimizationResult.to_dict() in the budget optimizer (POST /api/budget/<id>/optimize).
export type Allocation = {
  app_id: string;
  app_name: string;
  current_budget: number;
  recommended_budget: number;
  change_percentage: number;
  expected_roi: number; // fraction
  maintenance_budget: number;
  enhancement_budget: number;
  modernization_budget: number;
  allocation_rationale: string;
};
export type Scenario = {
  scenario_name: string;
  total_budget: number;
  total_allocated: number;
  expected_total_roi: number; // percent
  value_score: number; // fraction
  risk_score: number; // fraction
  allocations: Allocation[];
};
export type BudgetResult = {
  base_scenario: Scenario;
  alternative_scenarios?: Scenario[];
  multi_year_plan?: { years: number; value_trajectory: number[]; risk_trajectory: number[]; cumulative_investment: number; cumulative_savings: number; cumulative_roi: number };
  key_insights?: string[];
  quick_wins?: { app_name: string; investment: number; expected_roi: number }[];
};

export const DEFAULT_BUDGET = 1_000_000;
export const budgetPath = (id: string) => `/api/budget/${encodeURIComponent(id)}/optimize`;
export const budgetBody = (total: number) => ({ total_budget: total, include_what_if: true, include_multi_year: true });

// The optimizer is a pure calculation behind POST, so it is cached as a query keyed by the budget.
export const budgetQuery = (id: string, total: number) =>
  queryOptions({
    queryKey: ["portfolios", id, "budget", total] as const,
    queryFn: () => postJson<BudgetResult>(budgetPath(id), budgetBody(total)),
  });
