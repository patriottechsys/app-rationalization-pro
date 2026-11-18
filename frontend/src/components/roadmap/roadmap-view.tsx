"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarBlankIcon, CheckCircleIcon, StackIcon, WarningIcon } from "@phosphor-icons/react";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { portfolioQuery } from "@/lib/queries";
import { formatDate, roadmapQuery, type RoadmapPhase } from "@/lib/queries/roadmap";
import { formatMoney, formatMoneyShort } from "@/lib/portfolio";

const GanttChart = dynamic(() => import("@/components/roadmap/gantt-chart").then((m) => m.GanttChart), {
  ssr: false,
  loading: () => <Skeleton height="14rem" />,
});
const EffortImpactChart = dynamic(() => import("@/components/roadmap/effort-impact-chart").then((m) => m.EffortImpactChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-[4/3]" />,
});

type Crumbs = { label: string; href?: string }[];

export function RoadmapView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const crumbs: Crumbs = [{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Roadmap" }];
  if (portfolio.total_applications === 0)
    return (
      <>
        <PageHeader title="Roadmap" crumbs={crumbs} />
        <Card>
          <NothingPlanned icon={<StackIcon />} title="No applications to plan" description="Add applications to this portfolio to build a phased roadmap." />
        </Card>
      </>
    );
  return <RoadmapBody id={id} crumbs={crumbs} />;
}

function RoadmapBody({ id, crumbs }: { id: string; crumbs: Crumbs }) {
  const { data } = useSuspenseQuery(roadmapQuery(id));
  const s = data.executive_summary;
  const busy = s.timeline.filter((p) => p.total_actions > 0);
  const breakdown = Object.entries(s.action_breakdown).map(([k, n]) => `${n} ${k}`).join(" · ");
  const [tab, setTab] = useState(busy[0]?.phase ?? "");
  const p = busy.find((b) => b.phase === tab);

  return (
    <VStack gap={5}>
      <PageHeader title="Roadmap" crumbs={crumbs} lede={`${s.total_actions} ${s.total_actions === 1 ? "action" : "actions"} over ${Math.round(s.duration_months)} months`} />

      <Card padding={0}>
        <dl className="grid grid-cols-2 lg:grid-cols-4 lg:divide-x">
          <Stat className="p-6" value={s.total_actions} label="Actions" sub={breakdown || undefined} />
          <Stat className="p-6" value={s.total_savings} format="money" label="Savings a year" />
          <Stat className="p-6" value={s.quick_wins_count} label="Quick wins" sub={`${formatMoneyShort(s.quick_wins_savings)} a year`} />
          <Stat className="p-6" value={Math.round(s.duration_months)} label="Months" sub={`${s.timeline.length} phases`} />
        </dl>
      </Card>

      {s.total_actions === 0 ? (
        <Card>
          <NothingPlanned icon={<CalendarBlankIcon />} title="Nothing to schedule" description="No application needs retiring, modernizing or consolidating right now." />
        </Card>
      ) : (
        <>
          <Card>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>Timeline</Heading>
                <Text type="supporting">Faded phases have no actions.</Text>
              </VStack>
              <GanttChart rows={s.timeline.map((p) => ({ label: p.name, start: p.start_date, end: p.end_date, dim: p.total_actions === 0, tooltip: <PhaseTooltip phase={p} /> }))} />
            </VStack>
          </Card>

          <Grid gap={5} align="start" className="lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <Card>
              <VStack gap={4}>
                <Heading level={2}>Phases</Heading>
                <TabList value={tab} onChange={setTab} role="tablist" hasDivider>
                  {busy.map((b) => (
                    <Tab key={b.phase} value={b.phase} label={b.name} panelId="roadmap-phase" endContent={<Text type="supporting" hasTabularNumbers>{b.total_actions}</Text>} />
                  ))}
                </TabList>
                {p && (
                  <VStack gap={4} id="roadmap-phase" role="tabpanel">
                    <Text type="supporting" hasTabularNumbers>
                      {formatDate(p.start_date)} – {formatDate(p.end_date)} · {p.duration_weeks} weeks · {formatMoneyShort(p.total_savings)} a year
                    </Text>
                    <Table className="whitespace-nowrap [&_td]:max-w-none [&_th]:max-w-none">
                      <TableHeader>
                        <TableRow>
                          <TableHeaderCell>Application</TableHeaderCell>
                          <TableHeaderCell>Action</TableHeaderCell>
                          <TableHeaderCell className="text-right">Effort</TableHeaderCell>
                          <TableHeaderCell className="text-right">Impact</TableHeaderCell>
                          <TableHeaderCell className="text-right">Savings</TableHeaderCell>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {p.actions.map((a) => (
                          <TableRow key={a.app_name}>
                            <TableCell className="max-w-72 whitespace-normal">
                              <VStack gap={0.5}>
                                <Text weight="medium">{a.app_name}</Text>
                                <Text type="supporting">{a.rationale}</Text>
                              </VStack>
                            </TableCell>
                            <TableCell><Token label={a.action_type} className="capitalize" /></TableCell>
                            <TableCell className="text-right tabular-nums">{a.effort.toFixed(0)}</TableCell>
                            <TableCell className="text-right tabular-nums">{a.impact.toFixed(0)}</TableCell>
                            <TableCell className="text-right tabular-nums">{formatMoneyShort(a.estimated_savings)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {p.milestones.length > 0 && (
                      <List density="compact">
                        {p.milestones.map((m) => (
                          <ListItem
                            key={m.name}
                            align="first-line"
                            startContent={<CheckCircleIcon aria-hidden className="size-4 text-secondary" />}
                            label={<Text><Text weight="medium">{m.name}</Text> <Text type="supporting">· {m.success_metric}</Text></Text>}
                          />
                        ))}
                      </List>
                    )}
                  </VStack>
                )}
              </VStack>
            </Card>

            <Card>
              <VStack gap={4}>
                <VStack gap={1}>
                  <Heading level={2}>Effort vs impact</Heading>
                  <Text type="supporting">Dot size is savings a year.</Text>
                </VStack>
                <EffortImpactChart points={data.effort_impact_matrix} />
              </VStack>
            </Card>
          </Grid>

          {data.dependency_warnings.length > 0 && (
            <Card>
              <VStack gap={4}>
                <HStack gap={2} vAlign="center"><WarningIcon aria-hidden /><Heading level={2}>Dependencies</Heading></HStack>
                <Table className="whitespace-nowrap [&_td]:max-w-none [&_th]:max-w-none">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Application</TableHeaderCell>
                      <TableHeaderCell>Blocked by</TableHeaderCell>
                      <TableHeaderCell>Severity</TableHeaderCell>
                      <TableHeaderCell>Next step</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.dependency_warnings.map((w) => (
                      <TableRow key={`${w.app_name}-${w.blocked_by}`}>
                        <TableCell className="font-medium">{w.app_name}</TableCell>
                        <TableCell>{w.blocked_by}</TableCell>
                        <TableCell><Token label={w.severity} color={w.severity === "high" ? "red" : "default"} className="capitalize" /></TableCell>
                        <TableCell className="whitespace-normal text-secondary">{w.recommendation}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </VStack>
            </Card>
          )}
        </>
      )}
    </VStack>
  );
}

function PhaseTooltip({ phase: p }: { phase: RoadmapPhase }) {
  return (
    <>
      <p className="text-sm font-semibold">{p.name}</p>
      <p className="text-secondary">{formatDate(p.start_date)} – {formatDate(p.end_date)} · {p.duration_weeks} weeks</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-secondary">
        <dt>Actions</dt><dd className="text-right font-medium text-primary tabular-nums">{p.total_actions}</dd>
        <dt>Savings a year</dt><dd className="text-right font-medium text-primary tabular-nums">{formatMoney(p.total_savings)}</dd>
        <dt>Avg impact</dt><dd className="text-right font-medium text-primary tabular-nums">{p.avg_impact.toFixed(0)}</dd>
      </dl>
      <p className="max-w-60 text-secondary">{p.description}</p>
    </>
  );
}

function NothingPlanned({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return <EmptyState icon={icon} title={title} description={description} />;
}
