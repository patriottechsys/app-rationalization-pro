import { queryOptions } from "@tanstack/react-query";
import { ApiError, getJson } from "@/lib/http";

// Shape of BenchmarkEngine.generate_benchmark_report() (GET /api/portfolios/<id>/benchmark/full).
export type HealthBand = "critical" | "poor" | "fair" | "good" | "excellent";
export type BestPractice = { category: string; practice: string; description: string; benefit: string; effort: string; impact: string };
export type BenchmarkReport = {
  executive_summary: { maturity_level: string; overall_score: number; critical_gaps: number; improvement_potential: string };
  maturity_assessment: {
    maturity_level: string;
    composite_score: number;
    dimension_scores: { health_management: number; cost_efficiency: number; value_alignment: number };
    next_level_requirements: string[];
    recommendation: string;
  };
  health_benchmark: {
    health_score: number;
    benchmark_category: string;
    actual_distribution: Partial<Record<HealthBand, number>>;
    benchmark_distribution: Partial<Record<HealthBand, number>>;
    recommendation: string;
  };
  cost_benchmark: { efficiency_score: number; recommendation: string };
  peer_gaps: { area: string; severity: string; gap: string; recommendation: string; estimated_improvement: string }[];
  best_practices: BestPractice[];
};

export const benchmarkPath = (id: string) => `/api/portfolios/${encodeURIComponent(id)}/benchmark/full`;

/** The API answers 400 when the portfolio has no applications; treat that as "nothing to benchmark". */
export const reportOrNull = (p: Promise<{ benchmark_report: BenchmarkReport }>) =>
  p.then((d) => d.benchmark_report).catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 400) return null;
    throw e;
  });

export const benchmarkQuery = (id: string) =>
  queryOptions({
    queryKey: ["portfolios", id, "benchmark"] as const,
    queryFn: ({ signal }) => reportOrNull(getJson(benchmarkPath(id), signal)),
  });
