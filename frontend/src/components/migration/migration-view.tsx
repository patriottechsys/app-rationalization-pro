"use client";

import { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { StackIcon } from "@phosphor-icons/react";
import { Card } from "@astryxdesign/core/Card";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { portfolioQuery } from "@/lib/queries";
import { formatDate } from "@/lib/queries/roadmap";
import { migrationPlanQuery, type MigrationWave } from "@/lib/queries/migration";
import { CLOUD_PROVIDERS, cloudProviderSchema, PROVIDER_LABELS, type CloudProvider } from "@/lib/schemas/migration";
import { formatMoney, formatMoneyShort } from "@/lib/portfolio";

const GanttChart = dynamic(() => import("@/components/roadmap/gantt-chart").then((m) => m.GanttChart), {
  ssr: false,
  loading: () => <Skeleton height="8rem" />,
});
const DistributionChart = dynamic(() => import("@/components/migration/distribution-chart").then((m) => m.DistributionChart), {
  ssr: false,
  loading: () => <Skeleton height="9rem" />,
});

const weeks = (n: number) => `${n} ${n === 1 ? "week" : "weeks"}`;
const providerLabel = (k: string) => PROVIDER_LABELS[k] ?? k;
const strategyLabel = (k: string) => k.charAt(0).toUpperCase() + k.slice(1).replace("_", " ");

type Crumbs = { label: string; href?: string }[];

export function MigrationView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const crumbs: Crumbs = [{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Migration" }];
  if (portfolio.total_applications === 0)
    return (
      <>
        <PageHeader title="Migration" crumbs={crumbs} />
        <Card>
          <EmptyState icon={<StackIcon />} title="No applications to migrate" description="Add applications to this portfolio to plan cloud migration waves." />
        </Card>
      </>
    );
  return <Planner id={id} crumbs={crumbs} />;
}

function Planner({ id, crumbs }: { id: string; crumbs: Crumbs }) {
  const [provider, setProvider] = useState<CloudProvider>("aws");
  // A transition keeps the current plan on screen while the next provider's plan loads.
  const [switching, startTransition] = useTransition();
  const { data: plan } = useSuspenseQuery(migrationPlanQuery(id, provider));
  const apps = plan.waves.flatMap((w) => w.applications);
  const timed = plan.waves.filter((w): w is MigrationWave & { start_date: string; end_date: string } => !!w.start_date && !!w.end_date);

  return (
    <VStack gap={5}>
      <PageHeader
        title="Migration"
        crumbs={crumbs}
        lede={`${plan.waves.length} ${plan.waves.length === 1 ? "wave" : "waves"} · ${weeks(plan.total_duration_weeks)}`}
        actions={
          <HStack gap={2} vAlign="center">
            {switching && <Spinner aria-label="Loading plan" />}
            <SegmentedControl
              label="Target cloud"
              value={provider}
              onChange={(v) => {
                const p = cloudProviderSchema.safeParse(v);
                if (p.success) startTransition(() => setProvider(p.data));
              }}
            >
              {CLOUD_PROVIDERS.map((p) => <SegmentedControlItem key={p} value={p} label={PROVIDER_LABELS[p]} />)}
            </SegmentedControl>
          </HStack>
        }
      />

      <Card padding={0} aria-busy={switching}>
        <dl className="grid grid-cols-2 lg:grid-cols-4 lg:divide-x">
          <Stat className="p-6" value={plan.total_applications} label="Applications"
            sub={`${plan.applications_to_migrate} migrate · ${plan.applications_to_retire} retire · ${plan.applications_to_retain} retain`} />
          <Stat className="p-6" value={plan.total_migration_cost} format="money" label="Migration cost" />
          <Stat className="p-6" value={plan.total_annual_savings} format="money" label="Savings a year" sub={`${Math.round(plan.roi_percentage).toLocaleString("en-US")}% 3-year ROI`} />
          <Stat className="p-6" value={plan.payback_months} decimals={1} suffix="mo" label="Payback" sub={`${weeks(plan.total_duration_weeks)} to finish`} />
        </dl>
      </Card>

      <Grid gap={5} align="start" className="lg:grid-cols-2">
        <Card>
          <VStack gap={4}>
            <Heading level={2}>Strategy</Heading>
            <DistributionChart data={plan.strategy_distribution} label={strategyLabel} />
          </VStack>
        </Card>
        <Card>
          <VStack gap={4}>
            <Heading level={2}>Target cloud</Heading>
            <DistributionChart data={plan.provider_distribution} label={providerLabel} />
          </VStack>
        </Card>
      </Grid>

      <Card>
        <VStack gap={4}>
          <Heading level={2}>Waves</Heading>
          {timed.length > 0 && (
            <GanttChart
              rows={timed.map((w) => ({ label: `Wave ${w.wave_id + 1} · ${w.name}`, start: w.start_date, end: w.end_date, tooltip: <WaveTooltip wave={w} /> }))}
            />
          )}
          <CollapsibleGroup type="multiple" hasDividers>
            {plan.waves.map((w) => (
              <Collapsible
                key={w.wave_id}
                value={String(w.wave_id)}
                trigger={
                  <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap" className="flex-1">
                    <Text weight="medium">Wave {w.wave_id + 1} · {w.name}</Text>
                    <Text type="supporting" hasTabularNumbers>
                      {w.application_count} apps · {w.duration_weeks} wk · {formatMoneyShort(w.total_savings)}/yr
                    </Text>
                  </HStack>
                }
              >
                <VStack gap={4}>
                  <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <Fact label="Dates" value={w.start_date && w.end_date ? `${formatDate(w.start_date)} – ${formatDate(w.end_date)}` : "TBD"} />
                    <Fact label="Effort" value={`${w.total_effort_hours.toLocaleString("en-US")} h · team of ${w.required_team_size}`} />
                    <Fact label="Cost" value={formatMoney(w.total_cost)} />
                    <Fact label="Savings a year" value={formatMoney(w.total_savings)} />
                  </dl>
                  <HStack gap={2} wrap="wrap">
                    {w.applications.map((a) => <Token key={a.app_id} label={a.app_name} />)}
                  </HStack>
                </VStack>
              </Collapsible>
            ))}
          </CollapsibleGroup>
        </VStack>
      </Card>

      <Card>
        <VStack gap={4}>
          <Heading level={2}>Applications</Heading>
          <Table className="whitespace-nowrap [&_td]:max-w-none [&_th]:max-w-none">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Application</TableHeaderCell>
                <TableHeaderCell>Strategy</TableHeaderCell>
                <TableHeaderCell>Target</TableHeaderCell>
                <TableHeaderCell>Complexity</TableHeaderCell>
                <TableHeaderCell>Risk</TableHeaderCell>
                <TableHeaderCell className="text-right">Cost</TableHeaderCell>
                <TableHeaderCell className="text-right">Savings a year</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {apps.map((a) => (
                <TableRow key={a.app_id}>
                  <TableCell className="max-w-80 whitespace-normal">
                    <VStack gap={0.5}>
                      <Text weight="medium">{a.app_name}</Text>
                      <Text type="supporting">{a.strategy_rationale}</Text>
                    </VStack>
                  </TableCell>
                  <TableCell><Token label={strategyLabel(a.primary_strategy)} /></TableCell>
                  <TableCell>
                    <VStack gap={0.5}>
                      <Text>{providerLabel(a.target_provider)}</Text>
                      <Text type="supporting">{a.target_services.join(", ")}</Text>
                    </VStack>
                  </TableCell>
                  <TableCell className="capitalize">{a.complexity.replace("_", " ")}</TableCell>
                  <TableCell className="capitalize">{a.risk_level}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(a.estimated_cost)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(a.estimated_annual_savings)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </VStack>
      </Card>
    </VStack>
  );
}

function WaveTooltip({ wave: w }: { wave: MigrationWave }) {
  return (
    <>
      <p className="text-sm font-semibold">Wave {w.wave_id + 1} · {w.name}</p>
      <p className="capitalize text-secondary">{w.phase} · {w.duration_weeks} weeks</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-secondary">
        <dt>Applications</dt><dd className="text-right font-medium text-primary tabular-nums">{w.application_count}</dd>
        <dt>Effort</dt><dd className="text-right font-medium text-primary tabular-nums">{w.total_effort_hours.toLocaleString("en-US")} h</dd>
        <dt>Cost</dt><dd className="text-right font-medium text-primary tabular-nums">{formatMoney(w.total_cost)}</dd>
        <dt>Savings a year</dt><dd className="text-right font-medium text-primary tabular-nums">{formatMoney(w.total_savings)}</dd>
      </dl>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-label text-secondary">{label}</dt>
      <dd className="text-sm font-medium tabular-nums">{value}</dd>
    </div>
  );
}
