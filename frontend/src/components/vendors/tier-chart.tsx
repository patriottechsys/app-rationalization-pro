"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import type { Vendor } from "@/lib/queries/vendors";
import { VENDOR_TIERS } from "@/lib/schemas/vendors";
import { formatMoney, formatMoneyShort } from "@/lib/portfolio";

type Row = { tier: string; count: number; spend: number; share: number };

const config = {
  spend: { label: "Annual spend", color: "var(--color-accent)" },
  count: { label: "Vendors", color: "var(--color-accent)" },
} satisfies ChartConfig;

/** Vendors per tier, by spend or by count; hover a bar for both figures. */
export function TierChart({ vendors, metric }: { vendors: Vendor[]; metric: "spend" | "count" }) {
  const total = vendors.reduce((s, v) => s + (v.annual_spend ?? 0), 0) || 1;
  const rows: Row[] = VENDOR_TIERS.map((t) => {
    const xs = vendors.filter((v) => (v.tier ?? "tactical") === t);
    const spend = xs.reduce((s, v) => s + (v.annual_spend ?? 0), 0);
    return { tier: t.charAt(0).toUpperCase() + t.slice(1), count: xs.length, spend, share: spend / total };
  });
  return (
    <ChartContainer config={config} className="aspect-4/3 w-full">
      <BarChart data={rows} layout="vertical" margin={{ left: 4, right: 56 }} barCategoryGap={10}>
        <YAxis dataKey="tier" type="category" tickLine={false} axisLine={false} width={84} />
        <XAxis type="number" dataKey={metric} hide />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<TierTip />} />
        <Bar dataKey={metric} fill={`var(--color-${metric})`} maxBarSize={32} radius={6} fillOpacity={0.8} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey={metric} position="right" offset={10} className="fill-primary text-sm font-semibold" formatter={(v) => (metric === "spend" ? formatMoneyShort(Number(v)) : String(v))} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function TierTip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{r.tier}</p>
      <p className="font-display text-base">{formatMoney(r.spend)}</p>
      <p className="text-secondary">{r.count} {r.count === 1 ? "vendor" : "vendors"} · {Math.round(r.share * 100)}% of spend</p>
    </div>
  );
}
