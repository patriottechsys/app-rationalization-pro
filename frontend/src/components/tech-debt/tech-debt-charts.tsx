"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import { severityVar, type Severity } from "@/components/risk/severity";
import type { DebtSummary, DebtTrends } from "@/lib/queries/tech-debt";

const label = (k: string) => (k[0].toUpperCase() + k.slice(1)).replace(/_/g, " ");
const tooltipBox = "grid min-w-44 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md";

type CategoryRow = { category: string; hours: number; count: number; severity: number };
const categoryConfig = { hours: { label: "Effort hours", color: "var(--color-accent)" } } satisfies ChartConfig;

/** Effort hours per debt category; hover for item count and average severity. */
export function CategoryChart({ breakdown }: { breakdown: DebtSummary["category_breakdown"] }) {
  const data: CategoryRow[] = Object.entries(breakdown)
    .map(([category, b]) => ({ category, hours: b.effort_hours, count: b.count, severity: b.avg_severity }))
    .sort((a, b) => b.hours - a.hours);
  return (
    <ChartContainer config={categoryConfig} className="aspect-[16/10] w-full">
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 48 }} barCategoryGap={6}>
        <YAxis dataKey="category" type="category" tickLine={false} axisLine={false} width={104} tickFormatter={label} />
        <XAxis type="number" dataKey="hours" hide />
        <ChartTooltip
          cursor={{ fill: "var(--color-background-muted)", radius: 6 }}
          content={({ active, payload }) => {
            const r = active ? (payload?.[0]?.payload as CategoryRow | undefined) : undefined;
            if (!r) return null;
            return (
              <div className={tooltipBox}>
                <p className="text-sm font-semibold">{label(r.category)}</p>
                <p className="font-display text-base">{r.hours.toLocaleString()} hours</p>
                <p className="text-secondary">{r.count} {r.count === 1 ? "item" : "items"} · average severity {r.severity.toFixed(1)}</p>
              </div>
            );
          }}
        />
        <Bar dataKey="hours" fill="var(--color-hours)" radius={6} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="hours" position="right" offset={10} className="fill-primary text-sm font-semibold" formatter={(v) => `${Number(v)}h`} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

const GRADES: [string, Severity][] = [["A", "low"], ["B", "low"], ["C", "medium"], ["D", "high"], ["F", "critical"]];
const gradeConfig = Object.fromEntries(GRADES.map(([g, s]) => [g, { label: `Grade ${g}`, color: severityVar(s) }])) satisfies ChartConfig;

/** Applications per debt grade, A (least debt) to F. */
export function GradeChart({ grades }: { grades: Record<string, number> }) {
  const total = Object.values(grades).reduce((s, n) => s + n, 0) || 1;
  const data = GRADES.map(([g]) => ({ grade: g, apps: grades[g] ?? 0, fill: `var(--color-${g})` }));
  return (
    <ChartContainer config={gradeConfig} className="aspect-[16/10] w-full">
      <BarChart data={data} margin={{ top: 24, left: 4, right: 4 }}>
        <XAxis dataKey="grade" tickLine={false} axisLine={false} />
        <ChartTooltip
          cursor={{ fill: "var(--color-background-muted)", radius: 6 }}
          content={({ active, payload }) => {
            const r = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
            if (!r) return null;
            return (
              <div className={tooltipBox}>
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <i className="size-2 rounded-full" style={{ background: r.fill }} /> Grade {r.grade}
                </p>
                <p className="font-display text-base">{r.apps} {r.apps === 1 ? "application" : "applications"}</p>
                <p className="text-secondary">{Math.round((r.apps / total) * 100)}% of assessed applications</p>
              </div>
            );
          }}
        />
        <Bar dataKey="apps" radius={6} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="apps" position="top" offset={8} className="fill-primary text-sm font-semibold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

const trendConfig = { total_hours: { label: "Effort hours", color: "var(--color-accent)" } } satisfies ChartConfig;
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Outstanding debt effort over time. */
export function TrendChart({ points }: { points: DebtTrends["data_points"] }) {
  return (
    <ChartContainer config={trendConfig} className="aspect-[16/6] w-full">
      <AreaChart data={points} margin={{ top: 12, left: 4, right: 12 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="date" tickLine={false} axisLine={false} tickFormatter={day} minTickGap={24} />
        <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => `${v}h`} />
        <ChartTooltip
          cursor={{ stroke: "var(--color-text-primary)", strokeOpacity: 0.3 }}
          content={({ active, payload }) => {
            const p = active ? (payload?.[0]?.payload as DebtTrends["data_points"][number] | undefined) : undefined;
            if (!p) return null;
            return (
              <div className={tooltipBox}>
                <p className="text-sm font-semibold">{day(p.date)}</p>
                <p className="font-display text-base">{p.total_hours.toLocaleString()} hours</p>
                <p className="text-secondary">{p.item_count} open items</p>
              </div>
            );
          }}
        />
        <Area dataKey="total_hours" type="monotone" stroke="var(--color-total_hours)" strokeWidth={2} fill="var(--color-total_hours)" fillOpacity={0.12}
          activeDot={{ r: 5, stroke: "var(--color-background-surface)", strokeWidth: 2 }} />
      </AreaChart>
    </ChartContainer>
  );
}
