// Risk assessment: query options and API types for /api/portfolios/<id>/risk/full and per-app mitigation plans.
import { queryOptions } from "@tanstack/react-query";
import { ApiError, getJson } from "@/lib/http";

const enc = encodeURIComponent;

/** Turns an expected error status (for example 404 "not assessed yet") into `null` data. */
export const nullOn = (status: number) => (e: unknown) => {
  if (e instanceof ApiError && e.status === status) return null;
  throw e;
};

type Dimension<K extends string> = Record<K, number> & { risk_factors: string[] };

export type RiskApp = {
  app_name: string;
  composite_risk_score: number;
  risk_level: string;
  mitigation_priority: string;
  risk_factors: string[];
  technical_risk: Dimension<"technical_risk_score">;
  business_risk: Dimension<"business_risk_score">;
  security_risk: Dimension<"security_risk_score">;
  operational_risk: Dimension<"operational_risk_score">;
  financial_risk: Dimension<"financial_risk_score">;
};

export type RiskPoint = {
  app_name: string;
  business_value: number;
  composite_risk: number;
  cost: number;
  mitigation_priority: string;
  risk_level: string;
};

export type RiskFull = {
  portfolio_metrics: { avg_risk_score: number; max_risk_score: number; min_risk_score: number; std_dev: number; total_applications: number };
  risk_distribution: Record<string, number>;
  priority_distribution: Record<string, number>;
  high_risk_apps: RiskApp[];
  urgent_apps: RiskApp[];
  heatmap_data: RiskPoint[];
};

export type Mitigation = {
  error?: string;
  app_name: string;
  composite_score: number;
  current_risk_level: string;
  mitigation_priority: string;
  estimated_cost_reduction: number;
  recommendations: { area: string; action: string; rationale: string; priority: string; timeline: string; estimated_effort: string }[];
};

export const riskPaths = {
  full: (id: string) => `/api/portfolios/${enc(id)}/risk/full`,
  mitigation: (appId: string) => `/api/applications/${enc(appId)}/risk/mitigation`,
};

/** Full risk assessment; `null` when the portfolio has no applications (the API answers 400). */
export const riskQuery = (id: string) =>
  queryOptions({
    queryKey: ["portfolios", id, "risk", "full"],
    queryFn: ({ signal }) => getJson<RiskFull>(riskPaths.full(id), signal).catch(nullOn(400)),
  });

export const mitigationQuery = (id: string, appId: string) =>
  queryOptions({
    queryKey: ["portfolios", id, "risk", "mitigation", appId],
    queryFn: ({ signal }) => getJson<Mitigation>(riskPaths.mitigation(appId), signal),
  });
