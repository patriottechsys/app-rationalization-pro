// Compliance assessments of the portfolio's applications against regulatory frameworks.
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "@/lib/http";
import { nullOn } from "@/lib/queries/risk";

const enc = encodeURIComponent;

export type Framework = { name: string; description: string; requirements_count: number };

export type Requirement = { id: string; name: string; description: string; severity: string };

export type FrameworkDetails = {
  name: string;
  description: string;
  total_requirements: number;
  severity_breakdown: Record<string, number>;
  categories: Record<string, Requirement[]>;
};

export type Assessment = {
  id: string;
  application_id: string;
  assessed_at: string;
  compliance_level: string;
  compliance_percentage: number;
  risk_level: string;
  total_requirements: number;
  compliant_count: number;
  partial_count: number;
  non_compliant_count: number;
  critical_gaps_count: number;
};

export type ComplianceResults = { framework: string; assessments: Assessment[] };

export const compliancePaths = {
  frameworks: "/api/compliance/frameworks",
  framework: (name: string) => `/api/compliance/frameworks/${enc(name)}`,
  results: (id: string, fw: string) => `/api/portfolios/${enc(id)}/compliance/${enc(fw)}`,
};

export const frameworksQuery = () =>
  queryOptions({
    queryKey: ["compliance", "frameworks"],
    queryFn: ({ signal }) => getJson<Framework[]>(compliancePaths.frameworks, signal),
    staleTime: Infinity,
  });

export const frameworkQuery = (name: string) =>
  queryOptions({
    queryKey: ["compliance", "frameworks", name],
    queryFn: ({ signal }) => getJson<FrameworkDetails>(compliancePaths.framework(name), signal),
    staleTime: Infinity,
  });

/** Saved assessment for one framework; `null` until one has been run (the API answers 404). */
export const complianceResultsQuery = (id: string, fw: string) =>
  queryOptions({
    queryKey: ["portfolios", id, "compliance", fw],
    queryFn: ({ signal }) => getJson<ComplianceResults>(compliancePaths.results(id, fw), signal).catch(nullOn(404)),
  });
