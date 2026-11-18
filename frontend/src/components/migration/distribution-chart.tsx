"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";

type Row = { name: string; count: number; share: number };
const config = { count: { label: "Applications", color: "var(--color-accent)" } } satisfies ChartConfig;

/** Application count per bucket (strategy or provider); hover for share of the plan. */
export function DistributionChart({ data, label }: { data: Record<string, number>; label: (key: string) => string }) {
  const total = Object.values(data).reduce((s, n) => s + n, 0) || 1;
  const rows: Row[] = Object.entries(data)
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => ({ name: label(k), count: n, share: n / total }));

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: Math.max(120, rows.length * 44 + 16) }}>
      <BarChart data={rows} layout="vertical" margin={{ left: 4, right: 48 }} barCategoryGap={8}>
        <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={110} />
        <XAxis type="number" dataKey="count" hide allowDecimals={false} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<ShareTooltip />} />
        <Bar dataKey="count" fill="var(--color-count)" radius={6} maxBarSize={32} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="count" position="right" offset={10} className="fill-primary text-sm font-semibold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function ShareTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid min-w-40 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{r.name}</p>
      <p className="font-display text-base tabular-nums">{r.count} {r.count === 1 ? "app" : "apps"}</p>
      <p className="text-secondary">{Math.round(r.share * 100)}% of the plan</p>
    </div>
  );
}
