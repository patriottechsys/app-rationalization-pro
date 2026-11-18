import { queryOptions } from "@tanstack/react-query";
import { ApiError, getJson } from "@/lib/http";

// Shape of CostAnalysis.to_dict() in src/database/models.py.
export type Department = { department: string; total_cost: number; app_count: number; applications: string[]; avg_health: number; avg_value: number };
export type HiddenCost = { category: string; description: string; estimated_annual_cost: number; potential_savings: number; recommendation: string; affected_apps?: number };
export type QuickWin = { opportunity: string; app_count: number; effort: string; potential_savings: number };
export type Opportunity = { priority: number; category: string; potential_savings: number; effort: string; timeframe: string };
export type CostAnalysis = {
  id: string;
  analyzed_at: string | null;
  total_portfolio_cost: number | null;
  hidden_costs_total: number | null;
  potential_savings: number | null;
  savings_percentage: number | null;
  component_breakdown: Record<string, number> | null;
  department_allocation: { departments?: Department[] } | null;
  hidden_cost_categories: HiddenCost[] | null;
  quick_wins: QuickWin[] | null;
  top_opportunities: Opportunity[] | null;
};

export const costsPath = (id: string) => `/api/portfolios/${encodeURIComponent(id)}/cost-analysis`;

/** The API answers 404 until the first analysis is run; treat that as "no analysis yet". */
export const nullOn404 = <T,>(p: Promise<T>) =>
  p.catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });

export const costAnalysisQuery = (id: string) =>
  queryOptions({
    queryKey: ["portfolios", id, "costs"] as const,
    queryFn: ({ signal }) => nullOn404(getJson<CostAnalysis>(costsPath(id), signal)),
  });
