// Migration planner: POST /api/migration/:id/plan (src/*/migration_planner.py). The POST only computes a plan,
// it stores nothing, so it is cached as a query per cloud provider.
import { queryOptions } from "@tanstack/react-query";
import { postJson } from "@/lib/http";
import type { CloudProvider } from "@/lib/schemas/migration";

export type MigrationApp = {
  app_id: string;
  app_name: string;
  primary_strategy: string;
  target_provider: string;
  target_services: string[];
  complexity: string;
  risk_level: string;
  estimated_cost: number;
  estimated_annual_savings: number;
  estimated_duration_weeks: number;
  strategy_rationale: string;
};

export type MigrationWave = {
  wave_id: number;
  name: string;
  phase: string;
  start_date: string | null;
  end_date: string | null;
  duration_weeks: number;
  application_count: number;
  total_effort_hours: number;
  total_cost: number;
  total_savings: number;
  required_team_size: number;
  applications: MigrationApp[];
};

export type MigrationPlan = {
  total_applications: number;
  applications_to_migrate: number;
  applications_to_retire: number;
  applications_to_retain: number;
  total_migration_cost: number;
  total_annual_savings: number;
  payback_months: number;
  roi_percentage: number;
  total_duration_weeks: number;
  strategy_distribution: Record<string, number>;
  provider_distribution: Record<string, number>;
  waves: MigrationWave[];
};

export const migrationPath = (id: string) => `/api/migration/${encodeURIComponent(id)}/plan`;

export const migrationPlanQuery = (id: string, provider: CloudProvider) =>
  queryOptions({
    queryKey: ["portfolios", id, "migration", provider],
    queryFn: () => postJson<MigrationPlan>(migrationPath(id), { provider }),
  });
