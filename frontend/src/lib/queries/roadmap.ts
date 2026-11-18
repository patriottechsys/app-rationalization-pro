// Roadmap: /api/portfolios/:id/roadmap/full (src/rationalization/roadmap_engine.py).
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "@/lib/http";

export type RoadmapActionType = "retire" | "modernize" | "consolidate";

export type RoadmapAction = {
  app_name: string;
  action_type: RoadmapActionType;
  effort: number;
  impact: number;
  estimated_savings: number;
  priority_score: number;
  rationale: string;
  cost: number;
};

export type RoadmapPhase = {
  phase: string;
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  duration_weeks: number;
  total_actions: number;
  total_savings: number;
  avg_impact: number;
  actions: RoadmapAction[];
  milestones: { name: string; description: string; success_metric: string }[];
};

export type Quadrant = "Quick Wins" | "Strategic Priorities" | "Low Priority" | "Reconsider";

export type Roadmap = {
  executive_summary: {
    total_actions: number;
    total_savings: number;
    quick_wins_count: number;
    quick_wins_savings: number;
    duration_months: number;
    action_breakdown: Partial<Record<RoadmapActionType, number>>;
    timeline: RoadmapPhase[];
  };
  effort_impact_matrix: (Pick<RoadmapAction, "app_name" | "action_type" | "effort" | "impact" | "estimated_savings" | "priority_score"> & { quadrant: Quadrant })[];
  dependency_warnings: { app_name: string; action_type: RoadmapActionType; blocked_by: string; severity: "high" | "medium"; recommendation: string }[];
};

// Quadrant cut-offs from PrioritizationRoadmapEngine._get_quadrant.
export const QUICK_EFFORT_MAX = 40;
export const HIGH_IMPACT_MIN = 60;

// Dates arrive as ISO strings; format in UTC so server and browser render the same day.
export const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export const roadmapPath = (id: string) => `/api/portfolios/${encodeURIComponent(id)}/roadmap/full`;

export const roadmapQuery = (id: string) =>
  queryOptions({ queryKey: ["portfolios", id, "roadmap"], queryFn: ({ signal }) => getJson<Roadmap>(roadmapPath(id), signal) });
