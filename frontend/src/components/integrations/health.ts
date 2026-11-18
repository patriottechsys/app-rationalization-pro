import type { ChartConfig } from "@/components/charts/chart";

// Integration health is a severity scale, not a TIME category: primary for healthy, warn and destructive as it degrades.
export const healthConfig = {
  healthy: { label: "Healthy", color: "var(--color-accent)" },
  degraded: { label: "Degraded", color: "var(--color-text-secondary)" },
  unhealthy: { label: "Unhealthy", color: "var(--tolerate)" },
  critical: { label: "Critical", color: "var(--color-error)" },
} satisfies ChartConfig;
