"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import { formatMoney, formatMoneyShort } from "@/lib/portfolio";

export type CostBar = { label: string; value: number; notes?: string[] };
type Row = CostBar & { share: number };

const config = { value: { label: "Annual cost", color: "var(--color-accent)" } } satisfies ChartConfig;

/** Ranked horizontal bars of annual cost; hover a bar for the amount, its share and any notes. */
export function CostBarsChart({ data }: { data: CostBar[] }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const rows: Row[] = [...data].sort((a, b) => b.value - a.value).map((d) => ({ ...d, share: d.value / total }));
  return (
    <ChartContainer config={config} className="w-full" style={{ height: Math.max(rows.length * 44, 120) }}>
      <BarChart data={rows} layout="vertical" margin={{ left: 4, right: 72 }} barCategoryGap={8}>
        <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={150} />
        <XAxis type="number" dataKey="value" hide />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<CostTooltip />} />
        <Bar dataKey="value" fill="var(--color-value)" maxBarSize={28} radius={6} fillOpacity={0.8} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="value" position="right" offset={10} className="fill-primary text-sm font-semibold" formatter={(v) => formatMoneyShort(Number(v))} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function CostTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid max-w-72 min-w-48 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{r.label}</p>
      <p className="font-display text-base">{formatMoney(r.value)}</p>
      <p className="text-secondary">{Math.round(r.share * 100)}% of the total</p>
      {r.notes?.map((n) => <p key={n} className="text-secondary">{n}</p>)}
    </div>
  );
}
