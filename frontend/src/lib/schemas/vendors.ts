// Vendor input. Input UX only; the backend must validate as well.
import { z } from "zod";

export const VENDOR_TIERS = ["strategic", "tactical", "commodity", "emerging"] as const;
export const VENDOR_STATUSES = ["active", "probation", "under_review", "sunset"] as const;
export const FINANCIAL_RATINGS = ["AAA", "AA", "A", "BBB", "BB", "B"] as const;
export const CONTRACT_TYPES = ["subscription", "perpetual", "metered", "custom"] as const;

// Empty number inputs give NaN (valueAsNumber); NaN means "not recorded".
const optionalNumber = (label: string, min: number, max: number) =>
  z.union([z.nan(), z.number().min(min, `${label} is at least ${min}`).max(max, `${label} is at most ${max}`)]);
const optionalDate = (label: string) => z.union([z.literal(""), z.iso.date(`${label} must be a date`)]);

export const vendorInputSchema = z
  .object({
    name: z.string().trim().min(1, "Give the vendor a name").max(200, "Name must be 200 characters or fewer"),
    tier: z.enum(VENDOR_TIERS),
    status: z.enum(VENDOR_STATUSES),
    annual_spend: optionalNumber("Annual spend", 0, 10_000_000_000),
    years_in_business: optionalNumber("Years in business", 0, 500),
    financial_rating: z.union([z.literal(""), z.enum(FINANCIAL_RATINGS)]),
    contract_start: optionalDate("Contract start"),
    contract_end: optionalDate("Contract end"),
    contract_type: z.enum(CONTRACT_TYPES),
    security_score: optionalNumber("Security score", 0, 100),
    sla_uptime: optionalNumber("SLA uptime", 0, 100),
    last_security_audit: optionalDate("Last security audit"),
    compliances: z.string().trim().max(500, "Keep the list under 500 characters"),
    has_dr_plan: z.boolean(),
    has_incident_history: z.boolean(),
    publicly_traded: z.boolean(),
  })
  .refine((v) => !v.contract_start || !v.contract_end || v.contract_end >= v.contract_start, {
    message: "Contract end must be on or after the start",
    path: ["contract_end"],
  });
export type VendorInput = z.infer<typeof vendorInputSchema>;

export const emptyVendor: VendorInput = {
  name: "",
  tier: "tactical",
  status: "active",
  annual_spend: Number.NaN,
  years_in_business: Number.NaN,
  financial_rating: "",
  contract_start: "",
  contract_end: "",
  contract_type: "subscription",
  security_score: Number.NaN,
  sla_uptime: 99.9,
  last_security_audit: "",
  compliances: "",
  has_dr_plan: false,
  has_incident_history: false,
  publicly_traded: false,
};

const num = (n: number) => (Number.isNaN(n) ? null : n);

/** Valid form values to the POST /api/portfolios/<id>/vendors body (same defaults as the old page). */
export const toVendorPayload = (v: VendorInput) => ({
  ...v,
  annual_spend: num(v.annual_spend) ?? 0,
  years_in_business: num(v.years_in_business),
  financial_rating: v.financial_rating || null,
  contract_start: v.contract_start || null,
  contract_end: v.contract_end || null,
  security_score: num(v.security_score),
  sla_uptime: num(v.sla_uptime) ?? 99.9,
  last_security_audit: v.last_security_audit || null,
  compliances: v.compliances.split(",").map((c) => c.trim()).filter(Boolean),
});
