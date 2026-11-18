// Integrations module: types and query options (keys live under ["portfolios", id]).
import { queryOptions } from "@tanstack/react-query";
import { ApiError, getJson } from "@/lib/http";
import { keys } from "@/lib/queries";

export const HEALTH_STATUSES = ["healthy", "degraded", "unhealthy", "critical"] as const;
export type HealthStatus = (typeof HEALTH_STATUSES)[number];

export type Integration = {
  id: string;
  source_app_id: string;
  target_app_id: string | null;
  source_app_name: string | null;
  target_app_name: string | null;
  external_system: string | null;
  integration_type: string | null;
  protocol: string | null;
  data_sensitivity: string | null;
  avg_latency_ms: number | null;
  error_rate_percent: number | null;
  uptime_percent: number | null;
  daily_transactions: number | null;
  health_score: number | null;
  health_status: HealthStatus | null;
  has_monitoring: boolean | null;
  has_error_handling: boolean | null;
  has_retry_mechanism: boolean | null;
};

type Breakdown = Record<string, { count: number; avg_health: number }>;

export type IntegrationAnalysis = {
  overall_health: string;
  average_health_score: number;
  high_risk_integrations: Integration[] | null;
  bottlenecks: Integration[] | null;
  integration_type_breakdown: Breakdown | null;
  data_sensitivity_breakdown: Breakdown | null;
  recommendations: string[] | null;
};

type Get = <T>(path: string, signal?: AbortSignal) => Promise<T>;

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

/** Server prefetch only: absolute backend URL (the browser goes through the /api rewrite with getJson). */
export const serverGet: Get = async (path) => {
  const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new ApiError(res.status, `GET ${path} failed with ${res.status}`);
  return res.json();
};

export const integrationKey = (id: string) => [...keys.portfolio(id), "integrations"] as const;

export const integrationsQuery = (id: string, get: Get = getJson) =>
  queryOptions({
    queryKey: integrationKey(id),
    queryFn: ({ signal }) => get<Integration[]>(`/api/portfolios/${encodeURIComponent(id)}/integrations`, signal),
  });
