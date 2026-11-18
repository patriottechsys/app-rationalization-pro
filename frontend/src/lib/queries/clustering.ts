// Clustering module: response types. There is no GET endpoint; results come from the analyze mutation
// (POST /api/clustering/<id>/analyze), which is stateless on the backend.

export type ClusterApp = { app_id: string; app_name: string; annual_cost: number; category: string; vendor: string };

export type Cluster = {
  cluster_id: number;
  name: string;
  application_count: number;
  applications: ClusterApp[];
  characteristics: string[];
  cohesion_score: number;
  consolidation_potential: number;
  estimated_savings: number;
  primary_action: string;
};

export type ClusteringResult = {
  num_clusters: number;
  consolidation_candidates: number;
  overall_silhouette: number;
  total_consolidation_savings: number;
  clusters: Cluster[];
};

/** Clusters at or above this consolidation potential are listed as opportunities (same cut as the old page). */
export const OPPORTUNITY = 0.3;
