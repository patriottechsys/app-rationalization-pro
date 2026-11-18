"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import { scoreSeverity, severityVar, type Severity } from "@/components/risk/severity";

type Row = { dimension: string; score: number; level: Severity; fill: string };

const config = { score: { label: "Average risk" } } satisfies ChartConfig;

/** Average risk per dimension across the portfolio, coloured by level. */
export function DimensionChart({ averages }: { averages: Record<string, number> }) {
  const data: Row[] = Object.entries(averages)
    .map(([dimension, score]) => ({ dimension, score, level: scoreSeverity(score), fill: severityVar(scoreSeverity(score)) }))
    .sort((a, b) => b.score - a.score);
  return (
    <ChartContainer config={config} className="aspect-16/6 w-full">
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 48 }} barCategoryGap={8}>
        <YAxis dataKey="dimension" type="category" tickLine={false} axisLine={false} width={96} tickFormatter={(v: string) => v[0].toUpperCase() + v.slice(1)} />
        <XAxis type="number" dataKey="score" domain={[0, 100]} hide />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<DimensionTooltip />} />
        <Bar dataKey="score" radius={6} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="score" position="right" offset={10} className="fill-primary text-sm font-semibold" formatter={(v) => Number(v).toFixed(0)} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function DimensionTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid min-w-40 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="flex items-center gap-1.5 text-sm font-semibold capitalize">
        <i className="size-2 rounded-full" style={{ background: r.fill }} />
        {r.dimension} risk
      </p>
      <p className="font-display text-base">{r.score.toFixed(1)} / 100</p>
      <p className="text-secondary capitalize">{r.level} on average</p>
    </div>
  );
}
