"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import { METRICS } from "@/components/whatif/scenario-results";
import type { ScenarioMetrics } from "@/lib/queries/whatif";

const config = {
  before: { label: "Before", color: "var(--color-data-neutral)" },
  after: { label: "After", color: "var(--color-accent)" },
} satisfies ChartConfig;

type Row = { label: string; before: number; after: number; beforeText: string; afterText: string; pct: number };

/** Every metric indexed to its baseline (before = 100), so cost, scores and risk share one axis. Hover for real values. */
export function BeforeAfterChart({ before, after }: { before: ScenarioMetrics; after: ScenarioMetrics }) {
  const data: Row[] = METRICS.map((m) => {
    const b = before[m.key], a = after[m.key];
    const idx = b ? (a / b) * 100 : 100;
    return { label: m.label, before: 100, after: idx, beforeText: m.fmt(b), afterText: m.fmt(a), pct: idx - 100 };
  });

  return (
    <ChartContainer config={config} className="aspect-auto h-80 w-full">
      <BarChart data={data} layout="vertical" margin={{ top: 16, left: 4, right: 56 }} barCategoryGap={10} barGap={2}>
        <CartesianGrid horizontal={false} />
        <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={104} />
        <XAxis type="number" hide domain={[0, (max: number) => Math.max(120, Math.ceil(max / 10) * 10)]} />
        <ReferenceLine x={100} stroke="var(--color-text-primary)" strokeOpacity={0.35} strokeDasharray="4 4" label={{ value: "Today", position: "top", className: "fill-secondary text-xs" }} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<CompareTooltip />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="before" fill="var(--color-before)" radius={4} fillOpacity={0.6} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1 }} />
        <Bar dataKey="after" fill="var(--color-after)" radius={4} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="pct" position="right" offset={8} className="fill-primary text-xs font-semibold" formatter={(v) => { const n = Number(v); return n === 0 ? "0%" : `${n > 0 ? "+" : "−"}${Math.abs(n).toFixed(1)}%`; }} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function CompareTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid min-w-48 gap-1.5 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{r.label}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
        <dt className="flex items-center gap-1.5 text-secondary"><i className="size-2 rounded-full bg-(--color-before)" />Before</dt>
        <dd className="text-right font-medium tabular-nums">{r.beforeText}</dd>
        <dt className="flex items-center gap-1.5 text-secondary"><i className="size-2 rounded-full bg-(--color-after)" />After</dt>
        <dd className="text-right font-medium tabular-nums">{r.afterText}</dd>
      </dl>
      <p className="text-secondary tabular-nums">{r.pct === 0 ? "No change" : `${r.pct > 0 ? "+" : "−"}${Math.abs(r.pct).toFixed(1)}% vs today`}</p>
    </div>
  );
}
