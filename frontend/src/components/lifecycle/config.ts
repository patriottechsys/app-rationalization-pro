import type { ChartConfig } from "@/components/charts/chart";

// Lifecycle health is a severity scale, not a TIME category: primary when well, warn and destructive as it worsens.
export const lifecycleHealthConfig = {
  excellent: { label: "Excellent", color: "var(--color-accent)" },
  good: { label: "Good", color: "color-mix(in oklab, var(--color-accent) 55%, var(--color-background-surface))" },
  fair: { label: "Fair", color: "color-mix(in oklab, var(--tolerate) 45%, var(--color-background-surface))" },
  poor: { label: "Poor", color: "var(--tolerate)" },
  critical: { label: "Critical", color: "var(--color-error)" },
} satisfies ChartConfig;

export const healthColor = (h: string) => lifecycleHealthConfig[h as keyof typeof lifecycleHealthConfig]?.color ?? "var(--color-text-secondary)";

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
