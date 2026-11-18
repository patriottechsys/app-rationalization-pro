import { queryOptions } from "@tanstack/react-query";
import { getJson } from "@/lib/http";

// Shape of Vendor.to_dict() and VendorAssessment.to_dict() in src/database/models.py.
export type Vendor = {
  id: string;
  name: string;
  tier: string | null;
  status: string | null;
  years_in_business: number | null;
  financial_rating: string | null;
  publicly_traded: boolean | null;
  contract_start: string | null;
  contract_end: string | null;
  contract_type: string | null;
  annual_spend: number | null;
  security_score: number | null;
  sla_uptime: number | null;
  last_security_audit: string | null;
  compliances: string[] | null;
  has_dr_plan: boolean | null;
  has_incident_history: boolean | null;
};
export type VendorSummary = {
  total_vendors: number;
  total_spend: number;
  expiring_contracts: { vendor_id: string; vendor_name: string; contract_end: string; days_remaining: number; annual_spend: number | null }[];
};
export type VendorAssessment = {
  overall_risk_level: string;
  overall_risk_score: number;
  financial_risk_score: number;
  security_risk_score: number;
  operational_risk_score: number;
  compliance_risk_score: number;
  strategic_risk_score: number;
  concentration_risk_score: number;
  recommendations: string[] | null;
};

const enc = encodeURIComponent;
export const vendorsPath = (id: string) => `/api/portfolios/${enc(id)}/vendors`;
export const vendorSummaryPath = (id: string) => `/api/portfolios/${enc(id)}/vendors/summary`;

export const vendorKeys = { all: (id: string) => ["portfolios", id, "vendors"] as const };

export const vendorsQuery = (id: string) =>
  queryOptions({ queryKey: [...vendorKeys.all(id), "list"] as const, queryFn: ({ signal }) => getJson<Vendor[]>(vendorsPath(id), signal) });

export const vendorSummaryQuery = (id: string) =>
  queryOptions({ queryKey: [...vendorKeys.all(id), "summary"] as const, queryFn: ({ signal }) => getJson<VendorSummary>(vendorSummaryPath(id), signal) });
