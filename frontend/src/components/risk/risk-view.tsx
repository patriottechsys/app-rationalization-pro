"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ShieldWarningIcon, WrenchIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { scoreSeverity, SeverityBadge, severityBar } from "@/components/risk/severity";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { mitigationQuery, riskQuery, type RiskApp } from "@/lib/queries/risk";
import { formatMoney } from "@/lib/portfolio";

// Recharts is heavy: load the charts after the page shell, with skeletons in their place.
const DistributionChart = dynamic(() => import("@/components/risk/risk-charts").then((m) => m.DistributionChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-4/3" />,
});
const RiskScatter = dynamic(() => import("@/components/risk/risk-charts").then((m) => m.RiskScatter), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-16/10" />,
});

const LEVELS = ["critical", "high", "medium", "low", "minimal"];
const PRIORITIES = ["urgent", "high", "medium", "low"];

const dimensions = (a: RiskApp) => [
  { name: "Technical", score: a.technical_risk.technical_risk_score, factors: a.technical_risk.risk_factors },
  { name: "Business", score: a.business_risk.business_risk_score, factors: a.business_risk.risk_factors },
  { name: "Security", score: a.security_risk.security_risk_score, factors: a.security_risk.risk_factors },
  { name: "Operational", score: a.operational_risk.operational_risk_score, factors: a.operational_risk.risk_factors },
  { name: "Financial", score: a.financial_risk.financial_risk_score, factors: a.financial_risk.risk_factors },
];

export function RiskView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: risk } = useSuspenseQuery(riskQuery(id));
  const { data: apps } = useSuspenseQuery(applicationsQuery(id));
  const [view, setView] = useState<"level" | "priority">("level");
  const [planFor, setPlanFor] = useState<string | null>(null);

  const crumbs = [{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Risk" }];

  if (!risk) {
    return (
      <>
        <PageHeader title="Risk" crumbs={crumbs} />
        <Card>
          <EmptyState
            icon={<ShieldWarningIcon />}
            title="No applications to assess"
            description="Risk is scored from each application's health, value, security and cost."
            actions={<Button href={`/portfolios/${id}/applications`} label="Go to applications" />}
          />
        </Card>
      </>
    );
  }

  const m = risk.portfolio_metrics;
  const highRisk = (risk.risk_distribution.critical ?? 0) + (risk.risk_distribution.high ?? 0);
  const rows = [...risk.heatmap_data].sort((a, b) => b.composite_risk - a.composite_risk);
  const factors = new Map(risk.high_risk_apps.map((a) => [a.app_name, a.risk_factors]));
  const worst = risk.high_risk_apps[0];
  const appId = apps.find((a) => a.name === planFor)?.id;

  return (
    <>
      <PageHeader title="Risk" crumbs={crumbs} lede={`${m.total_applications} applications · risk scores ${m.min_risk_score.toFixed(0)} to ${m.max_risk_score.toFixed(0)} out of 100`} />

      <VStack gap={6}>
        <Card padding={0}>
          <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
            <Stat className="p-6" value={m.avg_risk_score} decimals={1} label="Average risk score" sub={`±${m.std_dev.toFixed(1)} across the portfolio`} />
            <Stat className="p-6" value={highRisk} label="High or critical risk" />
            <Stat className="p-6" value={risk.priority_distribution.urgent ?? 0} label="Urgent priority" />
            <Stat className="p-6" value={m.total_applications} label="Applications assessed" />
          </dl>
        </Card>

        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-2">
            <VStack gap={4}>
              <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
                <Heading level={2}>Distribution</Heading>
                <SegmentedControl size="sm" value={view} onChange={(v) => setView(v as typeof view)} label="Group applications by">
                  <SegmentedControlItem value="level" label="Risk level" />
                  <SegmentedControlItem value="priority" label="Priority" />
                </SegmentedControl>
              </HStack>
              {view === "level" ? (
                <DistributionChart levels={LEVELS} counts={risk.risk_distribution} />
              ) : (
                <DistributionChart levels={PRIORITIES} counts={risk.priority_distribution} />
              )}
            </VStack>
          </Card>
          <Card className="lg:col-span-3">
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>Business value against risk</Heading>
                <Text type="supporting">Bubble size is annual cost. Click one for its mitigation plan.</Text>
              </VStack>
              <RiskScatter points={risk.heatmap_data} onSelect={setPlanFor} />
            </VStack>
          </Card>
        </div>

        {worst && (
          <Card>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>{worst.app_name} by dimension</Heading>
                <Text type="supporting">The highest-risk application, score {worst.composite_risk_score.toFixed(1)}.</Text>
              </VStack>
              <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
                {dimensions(worst).map((d) => (
                  <VStack key={d.name} gap={2}>
                    <dt className="flex items-baseline justify-between text-label text-secondary">
                      {d.name} <span className="font-display text-stat-sm text-primary">{d.score.toFixed(0)}</span>
                    </dt>
                    <ProgressBar value={d.score} label={`${d.name} risk`} isLabelHidden variant={severityBar[scoreSeverity(d.score)]} />
                    <dd><Text type="supporting">{d.factors.join(", ") || "No flagged factors"}</Text></dd>
                  </VStack>
                ))}
              </dl>
            </VStack>
          </Card>
        )}

        <Card>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Applications by risk</Heading>
              <Text type="supporting">Highest first. Open a plan for recommended actions.</Text>
            </VStack>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Application</TableHeaderCell>
                  <TableHeaderCell>Risk</TableHeaderCell>
                  <TableHeaderCell className="text-right">Score</TableHeaderCell>
                  <TableHeaderCell>Priority</TableHeaderCell>
                  <TableHeaderCell className="text-right">Business value</TableHeaderCell>
                  <TableHeaderCell className="text-right">Annual cost</TableHeaderCell>
                  <TableHeaderCell><VisuallyHidden>Mitigation</VisuallyHidden></TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.app_name}>
                    <TableCell>
                      <Text weight="medium" display="block">{r.app_name}</Text>
                      {factors.has(r.app_name) && <Text type="supporting" display="block">{factors.get(r.app_name)!.slice(0, 3).join(", ")}</Text>}
                    </TableCell>
                    <TableCell><SeverityBadge level={r.risk_level} /></TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{r.composite_risk.toFixed(1)}</TableCell>
                    <TableCell><SeverityBadge level={r.mitigation_priority} /></TableCell>
                    <TableCell className="text-right tabular-nums">{r.business_value}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoney(r.cost)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" icon={<WrenchIcon />} label="Plan" onClick={() => setPlanFor(r.app_name)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </VStack>
        </Card>
      </VStack>

      <Drawer isOpen={!!planFor} onOpenChange={(open) => !open && setPlanFor(null)} label={`${planFor ?? ""} mitigation plan`} width="36rem" data-lenis-prevent>
        <VStack gap={6}>
          <DrawerHeader title={<span className="font-display text-display-3">{planFor}</span>} subtitle="Mitigation plan" onOpenChange={(open) => !open && setPlanFor(null)} />
          {planFor && (appId ? <MitigationPlan id={id} appId={appId} /> : <Text as="p" type="supporting">This application is no longer in the portfolio.</Text>)}
        </VStack>
      </Drawer>
    </>
  );
}

function MitigationPlan({ id, appId }: { id: string; appId: string }) {
  const { data, isPending, error } = useQuery(mitigationQuery(id, appId));
  if (isPending) return <Skeleton height="16rem" />;
  if (error || data.error) return <Text as="p" type="supporting" className="text-error">Could not load the plan: {error?.message ?? data?.error}</Text>;
  return (
    <VStack gap={6}>
      <HStack gap={2} wrap="wrap">
        <SeverityBadge level={data.current_risk_level} label={`${data.current_risk_level} risk`} />
        <SeverityBadge level={data.mitigation_priority} label={`${data.mitigation_priority} priority`} />
      </HStack>
      <dl className="grid grid-cols-2 gap-6">
        <Stat value={data.composite_score} decimals={1} label="Composite risk score" />
        <Stat value={data.estimated_cost_reduction} format="money" label="Estimated remediation cost" />
      </dl>
      {data.recommendations.length === 0 ? (
        <Text as="p" type="supporting">No specific actions recommended right now.</Text>
      ) : (
        <List hasDividers>
          {data.recommendations.map((r) => (
            <ListItem
              key={`${r.area}-${r.action}`}
              align="start"
              label={<Text weight="medium">{r.area}: {r.action}</Text>}
              description={<Text type="supporting">{r.rationale} · {r.estimated_effort} effort</Text>}
              endContent={
                <VStack gap={1} hAlign="end">
                  <SeverityBadge level={r.priority} />
                  <Text type="supporting" size="xsm">{r.timeline}</Text>
                </VStack>
              }
            />
          ))}
        </List>
      )}
    </VStack>
  );
}
