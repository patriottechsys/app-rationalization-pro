import type { ChartConfig } from "@/components/charts/chart";

// One chart config for every TIME chart: labels and colours come from the design tokens.
export const timeChartConfig = {
  Invest: { label: "Invest", color: "var(--invest)" },
  Tolerate: { label: "Tolerate", color: "var(--tolerate)" },
  Migrate: { label: "Migrate", color: "var(--migrate)" },
  Eliminate: { label: "Eliminate", color: "var(--eliminate)" },
} satisfies ChartConfig;
