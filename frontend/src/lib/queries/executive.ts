// Executive summary: GET /api/portfolio-dashboard/<id> (PortfolioDashboard.to_dict() in
// src/rationalization/portfolio_dashboard.py). Only the fields the page shows are typed.
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "@/lib/http";

export type TrendPoint = { period: string; value: number; forecast: boolean };
export type Trend = {
  metric_name: string;
  current_value: number;
  period_change: number;
  trend_direction: string;
  forecast_confidence: number;
  historical_data: TrendPoint[];
  forecast_data: TrendPoint[];
};

export type ExecutiveDashboard = {
  generated_at: string;
  scorecard: {
    overall_score: number;
    overall_status: string;
    industry_benchmark: number;
    cost_efficiency: number;
    technical_health: number;
    business_alignment: number;
    security_posture: number;
    operational_stability: number;
    innovation_readiness: number;
  };
  summary: {
    total_applications: number;
    total_annual_cost: number;
    potential_savings: number;
    projected_roi: number;
    top_cost_apps: { app_id: string; app_name: string; annual_cost: number }[];
    top_risk_apps: { app_id: string; app_name: string; risk_score: number }[];
    top_opportunities: { app_id: string; app_name: string; potential_savings: number; action: string }[];
  };
  cost_by_category: Record<string, number>;
  investment: {
    run_percentage: number;
    grow_percentage: number;
    transform_percentage: number;
    recommended_run: number;
    recommended_grow: number;
    recommended_transform: number;
    is_balanced: boolean;
    rebalancing_needed: string;
  };
  cost_trend?: Trend;
  health_trend?: Trend;
  risk_trend?: Trend;
  recommendations: {
    priority: number;
    title: string;
    description: string;
    impact: string;
    effort: string;
    timeline: string;
    estimated_savings: number;
    affected_apps: number;
  }[];
};

const path = (id: string) => `/api/portfolio-dashboard/${encodeURIComponent(id)}`;

export const executiveQuery = (id: string) =>
  queryOptions({
    queryKey: ["portfolios", id, "executive-dashboard"] as const,
    queryFn: ({ signal }) => getJson<ExecutiveDashboard>(path(id), signal),
  });

/**
 * Server-side prefetch: same data from the backend's absolute URL. Called only from the route's
 * server component. Not marked "server-only" because this file is also imported by the client view.
 */
export async function fetchExecutiveOnServer(id: string): Promise<ExecutiveDashboard> {
  const base = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");
  const res = await fetch(`${base}${path(id)}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${path(id)} failed with ${res.status}`);
  return res.json() as Promise<ExecutiveDashboard>;
}
