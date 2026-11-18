"use client";

import dynamic from "next/dynamic";
import { HStack } from "@astryxdesign/core/HStack";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import type { ScenarioMetrics, ScenarioResult } from "@/lib/queries/whatif";
import { formatMoney, formatMoneyShort } from "@/lib/portfolio";

const BeforeAfterChart = dynamic(() => import("@/components/whatif/before-after-chart").then((m) => m.BeforeAfterChart), {
  ssr: false,
  loading: () => <Skeleton height="18rem" />,
});

const sign = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "");
const signedMoney = (n: number) => sign(n) + formatMoneyShort(Math.abs(n));
const signedNum = (n: number, d: number) => sign(n) + Math.abs(n).toFixed(d);

export const METRICS: { key: keyof ScenarioMetrics; label: string; fmt: (n: number) => string; diff: (n: number) => string }[] = [
  { key: "total_apps", label: "Applications", fmt: (n) => n.toFixed(0), diff: (n) => signedNum(n, 0) },
  { key: "total_cost", label: "Annual cost", fmt: formatMoney, diff: signedMoney },
  { key: "avg_health", label: "Avg health", fmt: (n) => n.toFixed(2), diff: (n) => signedNum(n, 2) },
  { key: "avg_value", label: "Avg value", fmt: (n) => n.toFixed(2), diff: (n) => signedNum(n, 2) },
  { key: "avg_security", label: "Avg security", fmt: (n) => n.toFixed(2), diff: (n) => signedNum(n, 2) },
  { key: "risk_score", label: "Risk score", fmt: (n) => n.toFixed(1), diff: (n) => signedNum(n, 1) },
];

export function ScenarioResults({ result }: { result: ScenarioResult }) {
  const { baseline: before, new_state: after, impact, details: d } = result;
  const oneTime = d.one_time_cost ?? d.total_one_time_cost ?? 0;
  const touched = [
    ...(d.retired_apps ?? []).map((a) => ({ name: a.name, note: "retired" })),
    ...(d.eliminated_apps ?? []).map((name) => ({ name, note: "merged away" })),
    ...(d.modernized_apps ?? []).map((a) => ({ name: a.name, note: `health ${a.original_health} → ${a.new_health}` })),
    ...(d.actions_summary ?? []).map((name) => ({ name, note: "" })),
  ];

  return (
    <VStack gap={6}>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Delta label="Annual cost" value={signedMoney(impact.cost_change)} sub={`${signedNum(impact.cost_change_pct, 1)}%`} />
        <Delta label="One-time cost" value={formatMoneyShort(oneTime)} />
        <Delta label="Avg health" value={signedNum(impact.health_change, 2)} sub={`${signedNum(impact.health_change_pct, 1)}%`} />
        <Delta label="Risk score" value={signedNum(impact.risk_change, 1)} sub={`${signedNum(impact.risk_change_pct, 1)}%`} />
      </dl>

      <BeforeAfterChart before={before} after={after} />

      <Table className="whitespace-nowrap [&_td]:max-w-none [&_th]:max-w-none">
        <TableHeader>
          <TableRow>
            <TableHeaderCell>Metric</TableHeaderCell>
            <TableHeaderCell className="text-right">Before</TableHeaderCell>
            <TableHeaderCell className="text-right">After</TableHeaderCell>
            <TableHeaderCell className="text-right">Change</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {METRICS.map((m) => (
            <TableRow key={m.key}>
              <TableCell>{m.label}</TableCell>
              <TableCell className="text-right tabular-nums">{m.fmt(before[m.key])}</TableCell>
              <TableCell className="text-right tabular-nums">{m.fmt(after[m.key])}</TableCell>
              <TableCell className="text-right font-medium tabular-nums">{m.diff(after[m.key] - before[m.key])}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {result.scenario_type === "combined" && (
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Delta label="Annual savings" value={formatMoneyShort(d.total_annual_savings ?? 0)} />
          <Delta label="Net first year" value={signedMoney(d.net_first_year_impact ?? 0)} />
          <Delta label="ROI" value={`${(d.roi_percentage ?? 0).toFixed(1)}%`} />
          <Delta label="Actions" value={String(d.actions_summary?.length ?? 0)} />
        </dl>
      )}

      {touched.length > 0 && (
        <HStack gap={2} wrap="wrap">
          {touched.map((t) => (
            <Token key={t.name} label={t.name} endContent={t.note ? <Text type="supporting">{t.note}</Text> : undefined} />
          ))}
        </HStack>
      )}
    </VStack>
  );
}

function Delta({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="order-2 text-label text-secondary">{label}</dt>
      <dd className="order-1 font-display text-stat-sm tabular-nums">{value}</dd>
      {sub && <dd className="order-3 text-sm text-secondary">{sub}</dd>}
    </div>
  );
}
