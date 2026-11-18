"use client";

import { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useForm } from "@tanstack/react-form";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalculatorIcon, LightbulbIcon, LightningIcon, WalletIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { InputGroup, InputGroupText } from "@astryxdesign/core/InputGroup";
import { List, ListItem } from "@astryxdesign/core/List";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { portfolioQuery } from "@/lib/queries";
import { budgetQuery, DEFAULT_BUDGET, type BudgetResult } from "@/lib/queries/budget";
import { budgetInputSchema } from "@/lib/schemas/budget";
import { formatMoney } from "@/lib/portfolio";

const AllocationChart = dynamic(() => import("@/components/budget/budget-charts").then((m) => m.AllocationChart), {
  ssr: false,
  loading: () => <Skeleton height="24rem" />,
});
const ScenarioChart = dynamic(() => import("@/components/budget/budget-charts").then((m) => m.ScenarioChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-[16/5]" />,
});
const TrajectoryChart = dynamic(() => import("@/components/budget/budget-charts").then((m) => m.TrajectoryChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-[16/5]" />,
});
const CostBarsChart = dynamic(() => import("@/components/costs/cost-bars-chart").then((m) => m.CostBarsChart), {
  ssr: false,
  loading: () => <Skeleton height="10rem" />,
});

const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(0)}%`;
const TABS = [
  ["allocation", "Allocation"],
  ["scenarios", "What-if scenarios"],
  ["plan", "Multi-year plan"],
  ["insights", "Insights"],
] as const;

export function BudgetView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const crumbs = [{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Budget" }];
  if (portfolio.total_applications === 0) {
    return (
      <>
        <PageHeader title="Budget" crumbs={crumbs} />
        <Card>
          <EmptyState icon={<WalletIcon />} title="No applications to budget" description="Add applications to this portfolio, then optimize how the budget is spread across them." />
        </Card>
      </>
    );
  }
  return <Optimizer id={id} crumbs={crumbs} />;
}

function Optimizer({ id, crumbs }: { id: string; crumbs: { label: string; href?: string }[] }) {
  const [total, setTotal] = useState(DEFAULT_BUDGET);
  // A transition keeps the current results on screen while a new budget is optimized.
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<string>("allocation");
  const { data } = useSuspenseQuery(budgetQuery(id, total));
  const base = data.base_scenario;

  return (
    <>
      <PageHeader
        title="Budget"
        crumbs={crumbs}
        lede={`${formatMoney(base.total_allocated)} allocated across ${base.allocations.length} applications`}
        actions={<BudgetForm initial={total} pending={pending} onSubmit={(v) => startTransition(() => setTotal(v))} />}
      />
      <VStack gap={5} aria-busy={pending}>
        <Card padding={0}>
          <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
            <Stat className="p-6" value={base.total_budget} format="money" label="Total budget" />
            <Stat className="p-6" value={base.total_allocated} format="money" label="Allocated" />
            <Stat className="p-6" value={base.expected_total_roi} format="percent" label="Expected ROI" />
            <Stat className="p-6" value={base.value_score * 100} format="percent" label="Value score" />
          </dl>
        </Card>
        <VStack gap={6}>
          <TabList value={tab} onChange={setTab} role="tablist">
            {TABS.map(([v, l]) => <Tab key={v} value={v} label={l} panelId={`budget-${v}`} />)}
          </TabList>
          <VStack id={`budget-${tab}`} role="tabpanel">
            {tab === "allocation" && <AllocationTab base={base} />}
            {tab === "scenarios" && <ScenariosTab scenarios={data.alternative_scenarios ?? []} />}
            {tab === "plan" && <PlanTab plan={data.multi_year_plan} />}
            {tab === "insights" && <InsightsTab data={data} />}
          </VStack>
        </VStack>
      </VStack>
    </>
  );
}

function BudgetForm({ initial, pending, onSubmit }: { initial: number; pending: boolean; onSubmit: (total: number) => void }) {
  const form = useForm({
    defaultValues: { total_budget: initial },
    validators: { onBlur: budgetInputSchema, onSubmit: budgetInputSchema },
    onSubmit: ({ value }) => onSubmit(budgetInputSchema.parse(value).total_budget),
  });
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <HStack gap={2} vAlign="start">
        <form.Field name="total_budget">
          {(field) => {
            const invalid = field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <InputGroup
                label="Total budget"
                isLabelHidden
                className="w-48"
                status={invalid ? { type: "error", message: field.state.meta.errors.map((e) => e?.message).join(" ") } : undefined}
              >
                <InputGroupText>$</InputGroupText>
                <NumberInput
                  label="Total budget"
                  isLabelHidden
                  min={1}
                  step={10000}
                  value={Number.isNaN(field.state.value) ? null : field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(v) => field.handleChange(v)}
                />
              </InputGroup>
            );
          }}
        </form.Field>
        <Button type="submit" variant="primary" label="Optimize" icon={<CalculatorIcon />} isLoading={pending} />
      </HStack>
    </form>
  );
}

function AllocationTab({ base }: { base: BudgetResult["base_scenario"] }) {
  const sum = (k: "maintenance_budget" | "enhancement_budget" | "modernization_budget") => base.allocations.reduce((s, a) => s + a[k], 0);
  const mix = [
    { label: "Maintenance", value: sum("maintenance_budget") },
    { label: "Enhancement", value: sum("enhancement_budget") },
    { label: "Modernization", value: sum("modernization_budget") },
  ];
  const rows = [...base.allocations].sort((a, b) => Math.abs(b.change_percentage) - Math.abs(a.change_percentage));
  return (
    <VStack gap={5}>
      <Grid gap={5} className="lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Current versus recommended</Heading>
              <Text type="supporting">The ten largest recommended allocations.</Text>
            </VStack>
            <AllocationChart allocations={base.allocations} />
          </VStack>
        </Card>
        <Card>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Where the money goes</Heading>
              <Text type="supporting">Recommended budget by type of work.</Text>
            </VStack>
            <CostBarsChart data={mix} />
          </VStack>
        </Card>
      </Grid>
      <Card>
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={2}>Recommended changes</Heading>
            <Text type="supporting">Largest change first.</Text>
          </VStack>
          <Table className="whitespace-nowrap [&_td]:max-w-none [&_th]:max-w-none">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Application</TableHeaderCell>
                <TableHeaderCell className="text-right">Current</TableHeaderCell>
                <TableHeaderCell className="text-right">Recommended</TableHeaderCell>
                <TableHeaderCell className="text-right">Change</TableHeaderCell>
                <TableHeaderCell className="text-right">ROI</TableHeaderCell>
                <TableHeaderCell>Rationale</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((a) => (
                <TableRow key={a.app_id}>
                  <TableCell className="font-medium">{a.app_name}</TableCell>
                  <TableCell className="text-right tabular-nums text-secondary">{formatMoney(a.current_budget)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatMoney(a.recommended_budget)}</TableCell>
                  <TableCell className="text-right tabular-nums">{signed(a.change_percentage)}</TableCell>
                  <TableCell className="text-right tabular-nums">{(a.expected_roi * 100).toFixed(0)}%</TableCell>
                  <TableCell className="max-w-sm text-sm whitespace-normal text-secondary">{a.allocation_rationale}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </VStack>
      </Card>
    </VStack>
  );
}

function ScenariosTab({ scenarios }: { scenarios: BudgetResult["base_scenario"][] }) {
  if (scenarios.length === 0) return <Card><EmptyState title="No scenarios returned" /></Card>;
  return (
    <Card>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>Budget scenarios</Heading>
          <Text type="supporting">The same portfolio at higher and lower budgets.</Text>
        </VStack>
        <ScenarioChart scenarios={scenarios} />
        <Table className="whitespace-nowrap [&_td]:max-w-none [&_th]:max-w-none">
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Scenario</TableHeaderCell>
              <TableHeaderCell className="text-right">Allocated</TableHeaderCell>
              <TableHeaderCell className="text-right">Value score</TableHeaderCell>
              <TableHeaderCell className="text-right">Expected ROI</TableHeaderCell>
              <TableHeaderCell className="text-right">Risk score</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scenarios.map((s) => (
              <TableRow key={s.scenario_name}>
                <TableCell className="font-medium">{s.scenario_name}</TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(s.total_allocated)}</TableCell>
                <TableCell className="text-right tabular-nums">{(s.value_score * 100).toFixed(0)}%</TableCell>
                <TableCell className="text-right tabular-nums">{s.expected_total_roi.toFixed(0)}%</TableCell>
                <TableCell className="text-right tabular-nums">{(s.risk_score * 100).toFixed(0)}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </VStack>
    </Card>
  );
}

function PlanTab({ plan }: { plan: BudgetResult["multi_year_plan"] }) {
  if (!plan) return <Card><EmptyState title="No multi-year plan returned" /></Card>;
  return (
    <Card padding={0}>
      <dl className="grid grid-cols-1 divide-border border-b sm:grid-cols-3 sm:divide-x">
        <Stat className="p-6" size="sm" value={plan.cumulative_investment} format="money" label="Cumulative investment" />
        {/* Negative savings mean the plan costs more than today; CountUp cannot format negative money. */}
        <Stat className="p-6" size="sm" value={Math.abs(plan.cumulative_savings)} format="money" label={plan.cumulative_savings < 0 ? "Cumulative extra cost" : "Cumulative savings"} />
        <Stat className="p-6" size="sm" value={plan.cumulative_roi} format="percent" label="Cumulative ROI" />
      </dl>
      <VStack gap={4} padding={6}>
        <Heading level={2}>Value and risk over {plan.years} years</Heading>
        <TrajectoryChart plan={plan} />
      </VStack>
    </Card>
  );
}

function InsightsTab({ data }: { data: BudgetResult }) {
  const insights = data.key_insights ?? [];
  const wins = data.quick_wins ?? [];
  return (
    <Grid gap={5} className="lg:grid-cols-2">
      <Card>
        <VStack gap={4}>
          <Heading level={2}>Key insights</Heading>
          {insights.length === 0 ? <Text type="supporting">No insights for this budget.</Text> : (
            <List>
              {insights.map((i) => (
                <ListItem key={i} align="first-line" startContent={<LightbulbIcon aria-hidden className="size-4 text-accent" />} label={<Text>{i}</Text>} />
              ))}
            </List>
          )}
        </VStack>
      </Card>
      <Card>
        <VStack gap={4}>
          <Heading level={2}>Quick wins</Heading>
          {wins.length === 0 ? <Text type="supporting">No quick wins for this budget.</Text> : (
            <List>
              {wins.map((w) => (
                <ListItem
                  key={w.app_name}
                  align="first-line"
                  startContent={<LightningIcon aria-hidden className="size-4 text-accent" />}
                  label={w.app_name}
                  endContent={<Text type="supporting" hasTabularNumbers>{formatMoney(w.investment)} · {(w.expected_roi * 100).toFixed(0)}% ROI</Text>}
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>
    </Grid>
  );
}
