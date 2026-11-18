// Zod schemas for everything a user types. Forms validate with these (TanStack Form reads them
// as Standard Schema); payload builders turn valid values into what the API expects.
// Note: this is input UX, not a security boundary. The backend must validate too.
import { z } from "zod";

export const DATA_SENSITIVITY = ["public", "internal", "sensitive", "confidential", "restricted"] as const;
export const COMPLIANCE_FRAMEWORKS = ["CJIS", "StateRAMP", "TX-RAMP", "FISMA", "HIPAA", "SOX", "PCI-DSS", "GDPR"] as const;

const text = (label: string, max: number) => z.string().trim().max(max, `${label} must be ${max} characters or fewer`);
const score = (label: string) =>
  z.number({ error: `${label} must be a number` }).min(0, `${label} is at least 0`).max(10, `${label} is at most 10`);

export const portfolioInputSchema = z.object({
  name: text("Name", 120).min(1, "Give the portfolio a name"),
  organization: text("Organization", 120),
});
export type PortfolioInput = z.infer<typeof portfolioInputSchema>;

export const applicationInputSchema = z.object({
  name: text("Name", 120).min(1, "Give the application a name"),
  department: text("Department", 80),
  vendor: text("Vendor", 80),
  category: text("Category", 80),
  description: text("Description", 1000),
  business_value: score("Business value"),
  tech_health: score("Tech health"),
  security: score("Security"),
  strategic_fit: score("Strategic fit"),
  cost: z.number({ error: "Annual cost must be a number" }).min(0, "Annual cost cannot be negative").max(10_000_000_000, "Annual cost looks too large"),
  usage: z.number({ error: "Users must be a number" }).int("Users must be a whole number").min(0, "Users cannot be negative").max(100_000_000, "Users looks too large"),
  redundancy: z.boolean(),
  data_sensitivity: z.enum(DATA_SENSITIVITY),
  compliance_requirements: z.array(z.enum(COMPLIANCE_FRAMEWORKS)),
});
export type ApplicationInput = z.infer<typeof applicationInputSchema>;

export const emptyApplication: ApplicationInput = {
  name: "",
  department: "",
  vendor: "",
  category: "",
  description: "",
  business_value: 5,
  tech_health: 5,
  security: 5,
  strategic_fit: 5,
  cost: 0,
  usage: 0,
  redundancy: false,
  data_sensitivity: "internal",
  compliance_requirements: [],
};

/** Shape the Flask API expects (redundancy is 0/1; blanks become null). */
export function toApplicationPayload(v: ApplicationInput) {
  const blank = (s: string) => (s === "" ? null : s);
  return {
    ...v,
    department: blank(v.department),
    vendor: blank(v.vendor),
    category: blank(v.category),
    description: blank(v.description),
    redundancy: v.redundancy ? 1 : 0,
  };
}
