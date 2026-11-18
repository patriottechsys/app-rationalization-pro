// Risk heat map: eight risk dimensions per application, cross-tabbed by category, vendor and business unit.
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "@/lib/http";

export type HeatCell = { x_value: string; y_value: string; risk_score: number; severity: string; application_count: number; applications: string[] };

export type HeatMap = {
  title: string;
  x_axis_label: string;
  y_axis_label: string;
  x_categories: string[];
  y_categories: string[];
  cells: HeatCell[];
  hotspots: { x: string; y: string; apps: number; score: number }[];
  avg_risk: number;
  max_risk: number;
};

export type RiskProfile = {
  app_id: string;
  app_name: string;
  category: string;
  vendor: string;
  business_unit: string;
  overall_score: number;
  overall_severity: string;
  dimensions: Record<string, { score: number; severity: string; trend: string; contributing_factors: string[]; mitigation_actions: string[] }>;
};

export type RiskAlert = {
  alert_id: string;
  title: string;
  description: string;
  severity: string;
  category: string;
  affected_apps: string[];
  recommended_actions: string[];
};

export type Correlation = { dimension_1: string; dimension_2: string; correlation: number; strength: string; insight: string };

export type RiskHeatmap = {
  summary: {
    total_applications: number;
    critical_count: number;
    high_count: number;
    medium_count: number;
    low_count: number;
    dimension_averages: Record<string, number>;
  };
  alerts: RiskAlert[];
  heat_maps: Record<string, HeatMap>;
  correlations: Correlation[];
  application_profiles: RiskProfile[];
};

export const riskHeatmapPath = (id: string) => `/api/risk-heatmap/${encodeURIComponent(id)}`;

export const riskHeatmapQuery = (id: string) =>
  queryOptions({
    queryKey: ["portfolios", id, "risk-heatmap"],
    queryFn: ({ signal }) => getJson<RiskHeatmap>(riskHeatmapPath(id), signal),
    // shortcut: the API simulates risk profiles and returns new numbers on every call; only refetch on "Refresh" until it stores real assessments.
    staleTime: Infinity,
  });
