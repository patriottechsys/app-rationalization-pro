// Dependencies module: types and query options (keys live under ["portfolios", id] so portfolio-wide invalidation reaches them).
import { queryOptions } from "@tanstack/react-query";
import { ApiError, getJson } from "@/lib/http";
import { keys } from "@/lib/queries";

export type Dependency = {
  id: string;
  source_app_id: string;
  target_app_id: string;
  source_app_name: string | null;
  target_app_name: string | null;
  dependency_type: string | null;
  strength: string | null;
  description: string | null;
  is_critical_path: boolean | null;
};

export type DependencyAnalysis = {
  total_dependencies: number;
  circular_dependency_count: number;
  critical_path_count: number;
  circular_dependencies: string[][] | null;
  overall_risk_level: string;
  recommendations: string[] | null;
  analyzed_at: string | null;
};

type Get = <T>(path: string, signal?: AbortSignal) => Promise<T>;

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

/** Server prefetch only: absolute backend URL (the browser goes through the /api rewrite with getJson). */
export const serverGet: Get = async (path) => {
  const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new ApiError(res.status, `GET ${path} failed with ${res.status}`);
  return res.json();
};

export const dependencyKey = (id: string) => [...keys.portfolio(id), "dependencies"] as const;

export const dependenciesQuery = (id: string, get: Get = getJson) =>
  queryOptions({
    queryKey: dependencyKey(id),
    queryFn: ({ signal }) => get<Dependency[]>(`/api/portfolios/${encodeURIComponent(id)}/dependencies`, signal),
  });
