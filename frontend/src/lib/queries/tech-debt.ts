// Technical debt: portfolio summary, paydown roadmap and trend.
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "@/lib/http";
import type { RoadmapParams } from "@/lib/schemas/tech-debt";

const enc = encodeURIComponent;

export type DebtItem = { id: string; app_name: string; title: string; category: string; severity: string; effort_hours: number; priority_score: number };

export type DebtSummary = {
  portfolio_grade: string;
  average_debt_score: number;
  total_apps: number;
  total_debt_items: number;
  total_effort_hours: number;
  total_cost: number;
  trend: string;
  apps_by_grade: Record<string, number>;
  category_breakdown: Record<string, { count: number; effort_hours: number; avg_severity: number }>;
  top_priority_items: DebtItem[];
  recommendations: string[];
};

export type Sprint = { sprint: number; start_date: string; end_date: string; item_count: number; total_hours: number; estimated_cost: number; items: DebtItem[] };

export type DebtRoadmap = {
  total_sprints: number;
  total_hours_planned: number;
  completion_percentage: number;
  remaining_hours: number;
  remaining_items: number;
  sprints: Sprint[];
};

export type DebtTrends = { trend: string; change_percentage: number; period_days: number; data_points: { date: string; item_count: number; total_hours: number }[] };

/** Trend window the page shows, same as the old dashboard. */
export const TREND_DAYS = 90;

export const techDebtPaths = {
  summary: (id: string) => `/api/portfolios/${enc(id)}/tech-debt`,
  roadmap: (id: string, p: RoadmapParams) => `/api/portfolios/${enc(id)}/tech-debt/roadmap?budget_hours=${p.budget_hours}&sprint_weeks=${p.sprint_weeks}`,
  trends: (id: string, days: number) => `/api/portfolios/${enc(id)}/tech-debt/trends?days=${days}`,
};

export const debtSummaryQuery = (id: string) =>
  queryOptions({
    queryKey: ["portfolios", id, "tech-debt", "summary"],
    queryFn: ({ signal }) => getJson<DebtSummary>(techDebtPaths.summary(id), signal),
  });

export const debtRoadmapQuery = (id: string, p: RoadmapParams) =>
  queryOptions({
    queryKey: ["portfolios", id, "tech-debt", "roadmap", p],
    // The planner can loop forever when an item is larger than the sprint budget; give up so the form stays usable.
    queryFn: ({ signal }) => getJson<DebtRoadmap>(techDebtPaths.roadmap(id, p), AbortSignal.any([signal, AbortSignal.timeout(15_000)])),
    retry: false,
  });

export const debtTrendsQuery = (id: string, days: number) =>
  queryOptions({
    queryKey: ["portfolios", id, "tech-debt", "trends", days],
    queryFn: ({ signal }) => getJson<DebtTrends>(techDebtPaths.trends(id, days), signal),
  });
