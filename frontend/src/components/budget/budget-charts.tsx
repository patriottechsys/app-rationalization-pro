"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import type { Allocation, BudgetResult, Scenario } from "@/lib/queries/budget";
import { formatMoney, formatMoneyShort } from "@/lib/portfolio";

const activeBar = { fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 };
const pct = (n: number) => `${n.toFixed(0)}%`;
const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(0)}%`;

function Tip({ title, lines }: { title: string; lines: [string, string][] }) {
  return (
    <div className="grid min-w-52 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{title}</p>
      {lines.map(([k, v]) => (
        <p key={k} className="flex justify-between gap-4"><span className="text-secondary">{k}</span><span className="font-medium tabular-nums">{v}</span></p>
      ))}
    </div>
  );
}

type TipProps<T> = { active?: boolean; payload?: { payload: T }[] };

const allocationConfig = {
  current_budget: { label: "Current", color: "var(--color-data-neutral)" },
  recommended_budget: { label: "Recommended", color: "var(--color-accent)" },
} satisfies ChartConfig;

/** Current versus recommended budget for the ten largest recommended allocations. */
export function AllocationChart({ allocations }: { allocations: Allocation[] }) {
  const rows = [...allocations].sort((a, b) => b.recommended_budget - a.recommended_budget).slice(0, 10);
  return (
    <ChartContainer config={allocationConfig} className="w-full" style={{ height: rows.length * 52 + 48 }}>
      <BarChart data={rows} layout="vertical" margin={{ left: 4, right: 16 }} barGap={2} barCategoryGap={10}>
        <CartesianGrid horizontal={false} />
        <YAxis dataKey="app_name" type="category" tickLine={false} axisLine={false} width={160} />
        <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(v) => formatMoneyShort(Number(v))} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<AllocationTip />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="current_budget" fill="var(--color-current_budget)" radius={4} fillOpacity={0.85} activeBar={activeBar} />
        <Bar dataKey="recommended_budget" fill="var(--color-recommended_budget)" radius={4} fillOpacity={0.85} activeBar={activeBar} />
      </BarChart>
    </ChartContainer>
  );
}

function AllocationTip({ active, payload }: TipProps<Allocation>) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <Tip
      title={r.app_name}
      lines={[
        ["Current", formatMoney(r.current_budget)],
        ["Recommended", formatMoney(r.recommended_budget)],
        ["Change", signed(r.change_percentage)],
        ["Expected ROI", pct(r.expected_roi * 100)],
      ]}
    />
  );
}

const scenarioConfig = {
  value: { label: "Value score", color: "var(--color-accent)" },
  roi: { label: "Expected ROI", color: "var(--color-data-neutral)" },
} satisfies ChartConfig;

type ScenarioRow = Scenario & { value: number; roi: number };

/** Value score and expected ROI for each budget scenario. */
export function ScenarioChart({ scenarios }: { scenarios: Scenario[] }) {
  const rows: ScenarioRow[] = scenarios.map((s) => ({ ...s, value: s.value_score * 100, roi: s.expected_total_roi }));
  return (
    <ChartContainer config={scenarioConfig} className="aspect-[16/5] w-full">
      <BarChart data={rows} margin={{ top: 8, left: 0, right: 8 }} barGap={4}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="scenario_name" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => pct(Number(v))} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<ScenarioTip />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="value" fill="var(--color-value)" radius={4} fillOpacity={0.85} activeBar={activeBar} />
        <Bar dataKey="roi" fill="var(--color-roi)" radius={4} fillOpacity={0.85} activeBar={activeBar} />
      </BarChart>
    </ChartContainer>
  );
}

function ScenarioTip({ active, payload }: TipProps<ScenarioRow>) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <Tip
      title={r.scenario_name}
      lines={[
        ["Allocated", formatMoney(r.total_allocated)],
        ["Value score", pct(r.value)],
        ["Expected ROI", pct(r.roi)],
        ["Risk score", pct(r.risk_score * 100)],
      ]}
    />
  );
}

const trajectoryConfig = {
  value: { label: "Value score", color: "var(--color-accent)" },
  risk: { label: "Risk score", color: "var(--color-error)" },
} satisfies ChartConfig;

type YearRow = { year: string; value: number; risk: number };

/** Value and risk score per plan year. */
export function TrajectoryChart({ plan }: { plan: NonNullable<BudgetResult["multi_year_plan"]> }) {
  const rows: YearRow[] = plan.value_trajectory.map((v, i) => ({ year: `Year ${i + 1}`, value: v * 100, risk: (plan.risk_trajectory[i] ?? 0) * 100 }));
  return (
    <ChartContainer config={trajectoryConfig} className="aspect-[16/5] w-full">
      <LineChart data={rows} margin={{ top: 8, left: 0, right: 16 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="year" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={44} domain={[0, 100]} tickFormatter={(v) => pct(Number(v))} />
        <ChartTooltip cursor={{ stroke: "var(--color-border)" }} content={<YearTip />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Line dataKey="value" stroke="var(--color-value)" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 6, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }} />
        <Line dataKey="risk" stroke="var(--color-risk)" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 6, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }} />
      </LineChart>
    </ChartContainer>
  );
}

function YearTip({ active, payload }: TipProps<YearRow>) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return <Tip title={r.year} lines={[["Value score", pct(r.value)], ["Risk score", pct(r.risk)]]} />;
}
