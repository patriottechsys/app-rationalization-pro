"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRightIcon, CheckCircleIcon, CheckIcon, CircleIcon, EyeIcon, SunHorizonIcon } from "@phosphor-icons/react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { pixel, proportional, Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { formatDate, healthColor, lifecycleHealthConfig } from "@/components/lifecycle/config";
import { AppLifecycleDetail, SunsetPlanDetail } from "@/components/lifecycle/details";
import type { DistributionRow } from "@/components/lifecycle/distribution-chart";
import { TransitionForm } from "@/components/lifecycle/transition-form";
import { useLifecycleMutations } from "@/components/lifecycle/use-lifecycle-mutations";
import { portfolioQuery } from "@/lib/queries";
import { lifecycleAppsQuery, lifecycleSummaryQuery, sunsetPlansQuery, transitionsQuery, type Transition } from "@/lib/queries/lifecycle";
import { formatMoney } from "@/lib/portfolio";
import { LIFECYCLE_HEALTH, LIFECYCLE_STAGES } from "@/lib/schemas/lifecycle";
import type { ChartConfig } from "@/components/charts/chart";

const DistributionChart = dynamic(() => import("@/components/lifecycle/distribution-chart").then((m) => m.DistributionChart), {
  ssr: false,
  loading: () => <Skeleton className="aspect-16/8" />,
});

const stageConfig = { count: { label: "Applications", color: "var(--color-accent)" } } satisfies ChartConfig;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
type Detail = { kind: "app" | "plan"; id: string; title: string } | null;

function HealthLabel({ health }: { health: string }) {
  return (
    <HStack as="span" gap={1.5} vAlign="center" className="text-sm font-medium capitalize" style={{ color: healthColor(health) }}>
      <i className="size-1.5 rounded-full bg-current" />
      {health}
    </HStack>
  );
}

export function LifecycleView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: summary } = useSuspenseQuery(lifecycleSummaryQuery(id));
  const { data: { applications: apps } } = useSuspenseQuery(lifecycleAppsQuery(id));
  const { data: { pending_transitions: transitions } } = useSuspenseQuery(transitionsQuery(id));
  const { data: { sunset_plans: plans } } = useSuspenseQuery(sunsetPlansQuery(id));
  const { request, approve } = useLifecycleMutations(id);

  const [tab, setTab] = useState("overview");
  const [stage, setStage] = useState("all");
  const [health, setHealth] = useState("all");
  const [detail, setDetail] = useState<Detail>(null);
  const [approving, setApproving] = useState<Transition | null>(null);

  const nameOf = (appId: string) => apps.find((a) => a.app_id === appId)?.app_name ?? appId;
  const stageRows: DistributionRow[] = LIFECYCLE_STAGES.map((s) => ({
    key: s, label: cap(s), count: summary.stage_distribution[s] ?? 0, fill: "var(--color-count)",
    apps: apps.filter((a) => a.current_stage === s).map((a) => a.app_name),
  }));
  const healthRows: DistributionRow[] = LIFECYCLE_HEALTH.map((h) => ({
    key: h, label: cap(h), count: summary.health_distribution[h] ?? 0, fill: `var(--color-${h})`,
    apps: apps.filter((a) => a.current_health === h).map((a) => a.app_name),
  }));
  const rows = apps.filter((a) => (stage === "all" || a.current_stage === stage) && (health === "all" || a.current_health === health));
  const showApp = (appId: string, name: string) => setDetail({ kind: "app", id: appId, title: name });

  return (
    <>
      <PageHeader
        title="Lifecycle"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Lifecycle" }]}
        lede={`${summary.total_applications} applications · average age ${(summary.average_age_days / 365).toFixed(1)} years`}
      />

      <VStack gap={5}>
        <Card padding={0}>
          <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
            <Stat className="p-6" value={summary.total_applications} label="Applications" />
            <Stat className="p-6" value={summary.overdue_transitions.length} label="Overdue for a transition" valueClassName={summary.overdue_transitions.length ? "text-error" : undefined} />
            <Stat className="p-6" value={transitions.length} label="Pending transitions" />
            <Stat className="p-6" value={plans.length} label="Sunset plans" />
          </dl>
        </Card>

        <VStack gap={6}>
          <TabList value={tab} onChange={setTab} role="tablist" hasDivider>
            <Tab value="overview" label="Overview" panelId="lifecycle-overview" />
            <Tab value="applications" label="Applications" panelId="lifecycle-applications" />
            <Tab value="transitions" label="Transitions" panelId="lifecycle-transitions" endContent={<Badge label={transitions.length} />} />
            <Tab value="sunset" label="Sunset plans" panelId="lifecycle-sunset" endContent={<Badge label={plans.length} />} />
          </TabList>

          {tab === "overview" && (
            <VStack id="lifecycle-overview" role="tabpanel" gap={5}>
              <Grid gap={5} className="lg:grid-cols-2">
                <Panel title="Pipeline" description="Applications at each stage, from inception to retirement.">
                  <DistributionChart rows={stageRows} config={stageConfig} />
                </Panel>
                <Panel title="Health" description="Current health of each application.">
                  <DistributionChart rows={healthRows} config={lifecycleHealthConfig} />
                </Panel>
              </Grid>
              <Panel title="Overdue for a transition" description="Longer in their stage than expected.">
                {summary.overdue_transitions.length ? (
                  <List hasDividers edge="flush">
                    {summary.overdue_transitions.map((o) => (
                      <ListItem
                        key={o.app_id}
                        label={o.app_name}
                        description={cap(o.current_stage)}
                        endContent={
                          <HStack gap={2} vAlign="center">
                            <Text hasTabularNumbers className="font-display text-lg text-error">{o.days_overdue.toLocaleString()}</Text>
                            <Text type="supporting">days over</Text>
                            <IconButton variant="ghost" size="sm" label={`View ${o.app_name}`} icon={<EyeIcon />} onClick={() => showApp(o.app_id, o.app_name)} />
                          </HStack>
                        }
                      />
                    ))}
                  </List>
                ) : (
                  <Text type="supporting">Every application is within its expected stage duration.</Text>
                )}
              </Panel>
            </VStack>
          )}

          {tab === "applications" && (
            <Card id="lifecycle-applications" role="tabpanel">
              <VStack gap={4}>
                <HStack gap={3} vAlign="center" wrap="wrap">
                  <Selector label="Filter by stage" isLabelHidden width="11rem" value={stage} onChange={setStage} options={[{ value: "all", label: "All stages" }, ...LIFECYCLE_STAGES.map((s) => ({ value: s, label: cap(s) }))]} />
                  <Selector label="Filter by health" isLabelHidden width="11rem" value={health} onChange={setHealth} options={[{ value: "all", label: "All health" }, ...LIFECYCLE_HEALTH.map((h) => ({ value: h, label: cap(h) }))]} />
                  <Text type="supporting">{rows.length} of {apps.length}</Text>
                </HStack>
                {rows.length === 0 ? (
                  <Text as="p" color="secondary" justify="center" className="py-12">No applications match these filters.</Text>
                ) : (
                  <Table
                    data={rows}
                    idKey="app_id"
                    columns={[
                      { key: "app_name", header: "Application", width: proportional(2, { minWidth: 180 }), renderCell: (a) => <Text weight="medium">{a.app_name}</Text> },
                      { key: "current_stage", header: "Stage", renderCell: (a) => <Token size="sm" label={cap(a.current_stage)} /> },
                      { key: "current_health", header: "Health", renderCell: (a) => <HealthLabel health={a.current_health} /> },
                      {
                        key: "days_in_stage",
                        header: "Days in stage",
                        width: pixel(224),
                        renderCell: (a) => (
                          <VStack gap={1.5}>
                            <Text size="sm" hasTabularNumbers className={a.is_overdue ? "text-error" : undefined}>
                              {a.days_in_stage.toLocaleString()} / {a.expected_duration.toLocaleString()}
                            </Text>
                            <ProgressBar label="Time in stage against expected" isLabelHidden value={Math.min(100, (a.days_in_stage / (a.expected_duration || 1)) * 100)} />
                          </VStack>
                        ),
                      },
                      { key: "owner", header: "Owner", renderCell: (a) => a.owner ?? "—" },
                      {
                        key: "actions",
                        header: <span className="sr-only">Actions</span>,
                        width: pixel(56),
                        renderCell: (a) => <IconButton variant="ghost" size="sm" label={`View ${a.app_name}`} icon={<EyeIcon />} onClick={() => showApp(a.app_id, a.app_name)} />,
                      },
                    ]}
                  />
                )}
              </VStack>
            </Card>
          )}

          {tab === "transitions" && (
            <Grid id="lifecycle-transitions" role="tabpanel" gap={5} className="lg:grid-cols-5">
              <Panel title="Pending requests" description="Approving moves the application to its new stage." className="lg:col-span-3">
                {transitions.length ? (
                  <List hasDividers edge="flush">
                    {transitions.map((t) => {
                      const done = t.checklist_items.filter((c) => c.completed).length;
                      return (
                        <ListItem
                          key={t.id}
                          align="start"
                          label={<Text weight="medium">{nameOf(t.app_id)}</Text>}
                          endContent={<Button size="sm" variant="primary" label="Approve" icon={<CheckIcon />} isDisabled={approve.isPending} onClick={() => setApproving(t)} />}
                          description={
                            <VStack gap={2}>
                              <HStack as="span" gap={1.5} vAlign="center" className="capitalize">
                                {t.from_stage} <ArrowRightIcon aria-label="to" /> {t.to_stage}
                              </HStack>
                              <Text type="supporting">{t.requested_by} · {formatDate(t.requested_date)}{t.reason ? ` · ${t.reason}` : ""}</Text>
                              {t.checklist_items.length > 0 && (
                                <VStack gap={1.5}>
                                  <Text type="label" color="secondary">Checklist {done} / {t.checklist_items.length}</Text>
                                  <Grid columns={{ minWidth: 200 }} gap={1}>
                                    {t.checklist_items.map((c) => (
                                      <HStack key={c.item} gap={2} vAlign="center" className="text-sm">
                                        {c.completed ? <CheckCircleIcon aria-label="Done" weight="fill" className="text-accent" /> : <CircleIcon aria-label="Open" className="text-secondary" />}
                                        {c.item}
                                      </HStack>
                                    ))}
                                  </Grid>
                                </VStack>
                              )}
                            </VStack>
                          }
                        />
                      );
                    })}
                  </List>
                ) : (
                  <Text type="supporting">No transitions waiting for approval.</Text>
                )}
              </Panel>
              <Panel title="Request a transition" description="Only the next or previous stage is allowed." className="lg:col-span-2">
                <TransitionForm apps={apps} pending={request.isPending} onSubmit={(v) => request.mutateAsync(v).then(() => true, () => false)} />
              </Panel>
            </Grid>
          )}

          {tab === "sunset" && (
            <Card id="lifecycle-sunset" role="tabpanel">
              {plans.length === 0 ? (
                <EmptyState icon={<SunHorizonIcon />} title="No sunset plans" description="No application is being retired yet." />
              ) : (
                <Table
                  data={plans}
                  idKey="id"
                  columns={[
                    {
                      key: "app_name",
                      header: "Application",
                      width: proportional(2, { minWidth: 180 }),
                      renderCell: (p) => (
                        <VStack gap={0.5}>
                          <Text weight="medium">{p.app_name}</Text>
                          {(p.replacement_app_name ?? p.replacement_app_id) && <Text type="supporting">Replaced by {p.replacement_app_name ?? nameOf(p.replacement_app_id!)}</Text>}
                        </VStack>
                      ),
                    },
                    { key: "reason", header: "Reason", renderCell: (p) => cap(p.reason) },
                    { key: "target_date", header: "Target date", renderCell: (p) => <Text hasTabularNumbers>{formatDate(p.target_date)}</Text> },
                    {
                      key: "progress",
                      header: "Progress",
                      width: pixel(192),
                      renderCell: (p) => (
                        <VStack gap={1.5}>
                          <Text size="sm" hasTabularNumbers>{Math.round(p.progress_percentage)}% · <Text type="supporting">{cap(p.status)}</Text></Text>
                          <ProgressBar label="Plan progress" isLabelHidden value={p.progress_percentage} />
                        </VStack>
                      ),
                    },
                    { key: "estimated_savings", header: "Savings a year", align: "end", renderCell: (p) => <Text hasTabularNumbers>{formatMoney(p.estimated_savings)}</Text> },
                    { key: "steps", header: "Steps · risks", align: "end", renderCell: (p) => <Text hasTabularNumbers>{p.migration_steps_count} · {p.risks_count}</Text> },
                    {
                      key: "actions",
                      header: <span className="sr-only">Actions</span>,
                      width: pixel(56),
                      renderCell: (p) => <IconButton variant="ghost" size="sm" label={`View sunset plan for ${p.app_name}`} icon={<EyeIcon />} onClick={() => setDetail({ kind: "plan", id: p.id, title: `Sunset ${p.app_name}` })} />,
                    },
                  ]}
                />
              )}
            </Card>
          )}
        </VStack>
      </VStack>

      <Drawer isOpen={!!detail} onOpenChange={(open) => !open && setDetail(null)} label={detail?.title ?? "Details"} width="36rem" data-lenis-prevent="">
        <VStack gap={6}>
          <DrawerHeader
            title={detail?.title}
            subtitle={detail?.kind === "plan" ? "Retirement plan, steps and risks." : "Stage, health, metrics and forecast."}
            onOpenChange={(open) => !open && setDetail(null)}
          />
          {detail?.kind === "app" && <AppLifecycleDetail id={id} appId={detail.id} />}
          {detail?.kind === "plan" && <SunsetPlanDetail id={id} planId={detail.id} />}
        </VStack>
      </Drawer>

      <AlertDialog
        isOpen={!!approving}
        onOpenChange={(open) => !open && setApproving(null)}
        title={approving ? `Approve ${nameOf(approving.app_id)} moving to ${approving.to_stage}?` : "Approve transition?"}
        description="The application moves to the new stage right away."
        cancelLabel="Not yet"
        actionLabel="Approve"
        actionVariant="primary"
        isActionLoading={approve.isPending}
        onAction={() => approving && approve.mutate(approving.id, { onSettled: () => setApproving(null) })}
      />
    </>
  );
}

function Panel({ title, description, className, children }: { title: string; description?: string; className?: string; children: React.ReactNode }) {
  return (
    <Card className={className}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2} className="text-title">{title}</Heading>
          {description && <Text type="supporting">{description}</Text>}
        </VStack>
        {children}
      </VStack>
    </Card>
  );
}
