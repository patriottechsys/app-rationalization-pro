// Lifecycle module: types and query options (keys live under ["portfolios", id]).
import { queryOptions } from "@tanstack/react-query";
import { ApiError, getJson } from "@/lib/http";
import { keys } from "@/lib/queries";

export type LifecycleSummary = {
  total_applications: number;
  average_age_days: number;
  stage_distribution: Record<string, number>;
  health_distribution: Record<string, number>;
  overdue_transitions: { app_id: string; app_name: string; current_stage: string; days_overdue: number }[];
};

export type LifecycleApp = {
  app_id: string;
  app_name: string;
  current_stage: string;
  current_health: string;
  days_in_stage: number;
  expected_duration: number;
  is_overdue: boolean;
  lifecycle_age_days: number;
  business_criticality: string | null;
  owner: string | null;
  has_sunset_plan: boolean;
  has_pending_transition: boolean;
};

export type LifecycleAppDetail = LifecycleApp & {
  inception_date: string;
  metrics: {
    users_count: number;
    transactions_per_day: number;
    uptime_percentage: number;
    incident_count: number;
    satisfaction_score: number;
    cost_per_month: number;
    roi_percentage: number;
  };
  timeline: { id: string; from_stage: string | null; to_stage: string; date: string; duration_days: number; notes: string | null; approved_by: string | null }[];
  forecast: { estimated_retirement: string | null; forecast: { stage: string; estimated_start: string; estimated_duration_days: number }[] } | null;
};

export type Transition = {
  id: string;
  app_id: string;
  from_stage: string;
  to_stage: string;
  requested_date: string;
  requested_by: string;
  reason: string;
  checklist_items: { item: string; completed: boolean; required: boolean }[];
};

export type SunsetPlan = {
  id: string;
  app_id: string;
  app_name: string;
  reason: string;
  target_date: string;
  replacement_app_name: string | null;
  replacement_app_id: string | null;
  status: string;
  progress_percentage: number;
  estimated_savings: number;
  migration_steps_count: number;
  risks_count: number;
};

export type SunsetPlanDetail = SunsetPlan & {
  migration_steps: { order: number; step: string; status: string }[];
  risks: { risk: string; severity: string; mitigation: string }[];
};

type Get = <T>(path: string, signal?: AbortSignal) => Promise<T>;

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

/** Server prefetch only: absolute backend URL (the browser goes through the /api rewrite with getJson). */
export const serverGet: Get = async (path) => {
  const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new ApiError(res.status, `GET ${path} failed with ${res.status}`);
  return res.json();
};

export const lifecycleKey = (id: string) => [...keys.portfolio(id), "lifecycle"] as const;
const path = (id: string, sub = "") => `/api/portfolios/${encodeURIComponent(id)}/lifecycle${sub}`;

export const lifecycleSummaryQuery = (id: string, get: Get = getJson) =>
  queryOptions({ queryKey: [...lifecycleKey(id), "summary"], queryFn: ({ signal }) => get<LifecycleSummary>(path(id), signal) });

export const lifecycleAppsQuery = (id: string, get: Get = getJson) =>
  queryOptions({ queryKey: [...lifecycleKey(id), "apps"], queryFn: ({ signal }) => get<{ applications: LifecycleApp[] }>(path(id, "/apps"), signal) });

export const transitionsQuery = (id: string, get: Get = getJson) =>
  queryOptions({ queryKey: [...lifecycleKey(id), "transitions"], queryFn: ({ signal }) => get<{ pending_transitions: Transition[] }>(path(id, "/transitions"), signal) });

export const sunsetPlansQuery = (id: string, get: Get = getJson) =>
  queryOptions({ queryKey: [...lifecycleKey(id), "sunset-plans"], queryFn: ({ signal }) => get<{ sunset_plans: SunsetPlan[] }>(path(id, "/sunset-plans"), signal) });

export const lifecycleAppQuery = (id: string, appId: string) =>
  queryOptions({
    queryKey: [...lifecycleKey(id), "apps", appId],
    queryFn: ({ signal }) => getJson<LifecycleAppDetail>(path(id, `/apps/${encodeURIComponent(appId)}`), signal),
  });

export const sunsetPlanQuery = (id: string, planId: string) =>
  queryOptions({
    queryKey: [...lifecycleKey(id), "sunset-plans", planId],
    queryFn: ({ signal }) => getJson<SunsetPlanDetail>(path(id, `/sunset-plans/${encodeURIComponent(planId)}`), signal),
  });
