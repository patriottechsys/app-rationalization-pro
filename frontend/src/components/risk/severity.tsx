import { Token } from "@astryxdesign/core/Token";

export type Severity = "critical" | "high" | "medium" | "low";

/** Normalizes the API's severity, risk-level and priority words to four levels. */
export function toSeverity(level: string | null | undefined): Severity {
  const k = (level ?? "").toLowerCase();
  if (k === "critical" || k === "urgent") return "critical";
  if (k === "high" || k === "warning") return "high";
  if (k === "medium" || k === "info") return "medium";
  return "low";
}

/** 0 to 100 risk score to a level, with the thresholds the old heat map used. */
export const scoreSeverity = (score: number): Severity => (score >= 80 ? "critical" : score >= 60 ? "high" : score >= 40 ? "medium" : "low");

// Severity reuses the four status tokens: critical eliminate, high tolerate, medium migrate, low invest.
const token: Record<Severity, string> = { critical: "eliminate", high: "tolerate", medium: "migrate", low: "invest" };
export const severityVar = (s: Severity) => `var(--${token[s]})`;

export const severityText: Record<Severity, string> = {
  critical: "text-eliminate bg-eliminate-soft",
  high: "text-tolerate bg-tolerate-soft",
  medium: "text-migrate bg-migrate-soft",
  low: "text-invest bg-invest-soft",
};

// ProgressBar has no info variant, so medium falls back to the accent fill.
export const severityBar = { critical: "error", high: "warning", medium: "accent", low: "success" } as const satisfies Record<Severity, string>;

const tokenColor = { critical: "red", high: "orange", medium: "blue", low: "green" } as const satisfies Record<Severity, string>;

export function SeverityBadge({ level, label }: { level: string; label?: string | number }) {
  return <Token size="sm" color={tokenColor[toSeverity(level)]} label={String(label ?? level)} className="capitalize" />;
}
