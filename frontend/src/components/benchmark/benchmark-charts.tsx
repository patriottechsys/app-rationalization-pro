"use client";

import { Bar, BarChart, CartesianGrid, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import type { BenchmarkReport, HealthBand } from "@/lib/queries/benchmark";

const BANDS: HealthBand[] = ["critical", "poor", "fair", "good", "excellent"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
type TipProps<T> = { active?: boolean; payload?: { payload: T }[] };

const healthConfig = {
  actual: { label: "Your portfolio", color: "var(--color-accent)" },
  benchmark: { label: "Benchmark", color: "var(--color-text-secondary)" },
} satisfies ChartConfig;

type BandRow = { band: string; actual: number; benchmark: number };

/** Share of applications in each health band, against the benchmark distribution. */
export function HealthChart({ health }: { health: BenchmarkReport["health_benchmark"] }) {
  const rows: BandRow[] = BANDS.map((b) => ({
    band: cap(b),
    actual: (health.actual_distribution[b] ?? 0) * 100,
    benchmark: (health.benchmark_distribution[b] ?? 0) * 100,
  }));
  return (
    <ChartContainer config={healthConfig} className="aspect-3/2 w-full">
      <BarChart data={rows} margin={{ top: 8, left: 0, right: 8 }} barGap={4}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="band" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => `${v}%`} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<BandTip category={health.benchmark_category} />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="actual" fill="var(--color-actual)" radius={4} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }} />
        <Bar dataKey="benchmark" fill="var(--color-benchmark)" radius={4} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }} />
      </BarChart>
    </ChartContainer>
  );
}

function BandTip({ active, payload, category }: TipProps<BandRow> & { category: string }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  const gap = r.actual - r.benchmark;
  return (
    <div className="grid min-w-52 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{r.band} health</p>
      <p className="flex justify-between gap-4"><span className="text-secondary">Your portfolio</span><span className="font-medium tabular-nums">{r.actual.toFixed(1)}%</span></p>
      <p className="flex justify-between gap-4"><span className="text-secondary">Benchmark ({category.replace(/_/g, " ")})</span><span className="font-medium tabular-nums">{r.benchmark.toFixed(1)}%</span></p>
      <p className="text-secondary">{gap === 0 ? "On benchmark" : `${Math.abs(gap).toFixed(1)} points ${gap > 0 ? "above" : "below"} benchmark`}</p>
    </div>
  );
}

const TARGET = 80;
const dimensionConfig = {
  score: { label: "Your score", color: "var(--color-accent)" },
  target: { label: `Target (${TARGET})`, color: "var(--color-text-secondary)" },
} satisfies ChartConfig;

type DimRow = { dimension: string; score: number; target: number };

/** Maturity dimension scores (0 to 100) against the target. */
export function DimensionChart({ scores }: { scores: BenchmarkReport["maturity_assessment"]["dimension_scores"] }) {
  const rows: DimRow[] = [
    { dimension: "Health management", score: scores.health_management, target: TARGET },
    { dimension: "Cost efficiency", score: scores.cost_efficiency, target: TARGET },
    { dimension: "Value alignment", score: scores.value_alignment, target: TARGET },
  ];
  return (
    <ChartContainer config={dimensionConfig} className="mx-auto aspect-3/2 w-full">
      <RadarChart data={rows} outerRadius="72%">
        <PolarGrid />
        <PolarAngleAxis dataKey="dimension" />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <ChartTooltip content={<DimTip />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Radar dataKey="target" stroke="var(--color-target)" strokeDasharray="5 5" fill="none" />
        <Radar dataKey="score" stroke="var(--color-score)" fill="var(--color-score)" fillOpacity={0.25} dot={{ r: 3, fillOpacity: 1 }} activeDot={{ r: 6, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }} />
      </RadarChart>
    </ChartContainer>
  );
}

function DimTip({ active, payload }: TipProps<DimRow>) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{r.dimension}</p>
      <p className="font-display text-base">{r.score.toFixed(1)} <span className="text-xs text-secondary">of 100</span></p>
      <p className="text-secondary">{r.score >= r.target ? "At or above target" : `${(r.target - r.score).toFixed(1)} below the ${r.target} target`}</p>
    </div>
  );
}
