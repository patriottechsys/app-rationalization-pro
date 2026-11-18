"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import type { ExecutiveDashboard, Trend } from "@/lib/queries/executive";
import { formatMoney, formatMoneyShort } from "@/lib/portfolio";

// Not TIME data, so no TIME hues: primary for the measured value, outline for targets and forecasts.
const costConfig = { cost: { label: "Annual cost", color: "var(--color-accent)" } } satisfies ChartConfig;
const investConfig = {
  current: { label: "Current", color: "var(--color-accent)" },
  recommended: { label: "Recommended", color: "var(--color-text-secondary)" },
} satisfies ChartConfig;
const trendConfig = {
  actual: { label: "Actual", color: "var(--color-accent)" },
  forecast: { label: "Forecast", color: "var(--color-accent)" },
} satisfies ChartConfig;

const tip = "grid min-w-44 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md";
type TipProps<T> = { active?: boolean; payload?: { payload: T }[] };

type CostRow = { category: string; cost: number; share: number };

export function CostByCategoryChart({ data }: { data: Record<string, number> }) {
  const total = Object.values(data).reduce((s, v) => s + v, 0) || 1;
  const rows: CostRow[] = Object.entries(data)
    .map(([category, cost]) => ({ category, cost, share: cost / total }))
    .sort((a, b) => b.cost - a.cost);
  return (
    <ChartContainer config={costConfig} className="aspect-auto w-full" style={{ height: rows.length * 40 + 8 }}>
      <BarChart data={rows} layout="vertical" margin={{ left: 4, right: 72 }} barCategoryGap={8}>
        <YAxis dataKey="category" type="category" tickLine={false} axisLine={false} width={112} />
        <XAxis type="number" dataKey="cost" hide />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<CostTip />} />
        <Bar dataKey="cost" fill="var(--color-cost)" radius={6} fillOpacity={0.8} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="cost" position="right" offset={10} className="fill-primary text-sm font-semibold" formatter={(v) => formatMoneyShort(Number(v))} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function CostTip({ active, payload }: TipProps<CostRow>) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className={tip}>
      <p className="text-sm font-semibold">{r.category}</p>
      <p className="font-display text-base">{formatMoney(r.cost)}</p>
      <p className="text-secondary">{Math.round(r.share * 100)}% of annual spend</p>
    </div>
  );
}

type InvestRow = { bucket: string; current: number; recommended: number };

export function InvestmentChart({ investment: i }: { investment: ExecutiveDashboard["investment"] }) {
  const rows: InvestRow[] = [
    { bucket: "Run", current: i.run_percentage, recommended: i.recommended_run },
    { bucket: "Grow", current: i.grow_percentage, recommended: i.recommended_grow },
    { bucket: "Transform", current: i.transform_percentage, recommended: i.recommended_transform },
  ];
  return (
    <ChartContainer config={investConfig} className="aspect-16/9 w-full">
      <BarChart data={rows} margin={{ top: 8, left: -12 }} barGap={4}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="bucket" tickLine={false} axisLine={false} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<InvestTip />} />
        <ChartLegend content={<ChartLegendContent />} />
        {(["current", "recommended"] as const).map((k) => (
          <Bar key={k} dataKey={k} fill={`var(--color-${k})`} radius={[6, 6, 0, 0]} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }} />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

function InvestTip({ active, payload }: TipProps<InvestRow>) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  const gap = r.current - r.recommended;
  return (
    <div className={tip}>
      <p className="text-sm font-semibold">{r.bucket}</p>
      <p className="font-display text-base">{r.current.toFixed(0)}% <span className="text-secondary">of budget</span></p>
      <p className="text-secondary">Target {r.recommended.toFixed(0)}% · {gap === 0 ? "on target" : `${Math.abs(gap).toFixed(0)} pts ${gap > 0 ? "over" : "under"}`}</p>
    </div>
  );
}

type TrendRow = { period: string; actual?: number; forecast?: number };
export type TrendFormat = "money" | "percent";

const monthOf = (period: string, year = false) =>
  new Date(`${period}-01T00:00:00Z`).toLocaleString("en-US", { month: "short", year: year ? "numeric" : undefined, timeZone: "UTC" });
const fmt = (v: number, f: TrendFormat) => (f === "money" ? formatMoneyShort(v) : `${v.toFixed(1)}%`);

/** Six months of history (solid) and the forecast (dashed), joined at the latest actual. */
export function TrendChart({ trend, format }: { trend: Trend; format: TrendFormat }) {
  const hist = trend.historical_data;
  const rows: TrendRow[] = [
    ...hist.map((p, i) => ({ period: p.period, actual: p.value, forecast: i === hist.length - 1 ? p.value : undefined })),
    ...trend.forecast_data.map((p) => ({ period: p.period, forecast: p.value })),
  ];
  return (
    <ChartContainer config={trendConfig} className="aspect-16/7 w-full">
      <LineChart data={rows} margin={{ top: 8, right: 12, left: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="period" tickLine={false} axisLine={false} tickFormatter={(p) => monthOf(p)} />
        <YAxis tickLine={false} axisLine={false} width={64} domain={["auto", "auto"]} tickFormatter={(v) => fmt(v, format)} />
        <ChartTooltip cursor={{ stroke: "var(--color-border)" }} content={<TrendTip format={format} />} />
        <Line dataKey="actual" type="monotone" stroke="var(--color-actual)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--color-background-surface)" }} />
        <Line dataKey="forecast" type="monotone" stroke="var(--color-forecast)" strokeWidth={2} strokeDasharray="5 5" strokeOpacity={0.6} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--color-background-surface)" }} />
      </LineChart>
    </ChartContainer>
  );
}

function TrendTip({ active, payload, format }: TipProps<TrendRow> & { format: TrendFormat }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  const isForecast = r.actual === undefined;
  return (
    <div className={tip}>
      <p className="text-sm font-semibold">{monthOf(r.period, true)}</p>
      <p className="font-display text-base">{fmt((isForecast ? r.forecast : r.actual) ?? 0, format)}</p>
      <p className="text-secondary">{isForecast ? "Forecast" : "Actual"}</p>
    </div>
  );
}
