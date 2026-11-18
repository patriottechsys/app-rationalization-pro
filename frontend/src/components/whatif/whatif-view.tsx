"use client";

import { useState } from "react";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { ChartBarIcon, LightbulbIcon, StackIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { ScenarioForm } from "@/components/whatif/scenario-form";
import { ScenarioResults } from "@/components/whatif/scenario-results";
import { postJson } from "@/lib/http";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { simulatePath, whatifQuery, type RecommendedScenario, type ScenarioResult } from "@/lib/queries/whatif";
import { emptyScenario, fromRecommendation, toScenarioPayload, type ScenarioInput } from "@/lib/schemas/whatif";
import { formatMoneyShort } from "@/lib/portfolio";
import { useNotify } from "@/hooks/use-notify";

export function WhatIfView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const crumbs = [{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "What-If" }];

  if (portfolio.total_applications === 0)
    return (
      <>
        <PageHeader title="What-If" crumbs={crumbs} />
        <Card>
          <EmptyState icon={<StackIcon />} title="No applications to simulate" description="Add applications to this portfolio, then come back to test scenarios." />
        </Card>
      </>
    );
  return <Simulator id={id} crumbs={crumbs} />;
}

function Simulator({ id, crumbs }: { id: string; crumbs: { label: string; href?: string }[] }) {
  const { data: apps } = useSuspenseQuery(applicationsQuery(id));
  const { data } = useSuspenseQuery(whatifQuery(id));
  const b = data.baseline;
  // Applying a recommendation remounts the form with its values.
  const [draft, setDraft] = useState<{ key: number; value: ScenarioInput }>({ key: 0, value: emptyScenario });

  const notify = useNotify();
  // A simulation computes and stores nothing, so there is nothing to invalidate.
  const simulate = useMutation({
    mutationFn: (body: object) => postJson<{ scenario_result: ScenarioResult }>(simulatePath(id), body).then((r) => r.scenario_result),
    onError: (e: Error) => notify.error("Could not run the scenario", e.message),
  });

  const apply = (r: RecommendedScenario) => {
    setDraft((d) => ({ key: d.key + 1, value: fromRecommendation(r) }));
    simulate.mutate(r); // posted as-is: keeps multi-group consolidations intact
  };

  return (
    <VStack gap={5}>
      <PageHeader title="What-If" crumbs={crumbs} lede="Test a change before you make it." />

      <Card padding={0}>
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 lg:divide-x">
          <Stat size="sm" className="p-5" value={b.total_apps} label="Applications" />
          <Stat size="sm" className="p-5" value={b.total_cost} format="money" label="Annual cost" />
          <Stat size="sm" className="p-5" value={b.avg_health} decimals={1} label="Avg health" />
          <Stat size="sm" className="p-5" value={b.avg_value} decimals={1} label="Avg value" />
          <Stat size="sm" className="p-5" value={b.avg_security} decimals={1} label="Avg security" />
          <Stat size="sm" className="p-5" value={b.risk_score} label="Risk score" />
        </dl>
      </Card>

      <Grid gap={5} align="start" className="lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <VStack gap={5}>
          <Card>
            <VStack gap={4}>
              <Heading level={2}>Scenario</Heading>
              <ScenarioForm
                key={draft.key}
                apps={apps}
                initial={draft.value}
                pending={simulate.isPending}
                onSubmit={(v) => simulate.mutate(toScenarioPayload(v))}
              />
            </VStack>
          </Card>

          {data.recommended_scenarios.length > 0 && (
            <Card>
              <VStack gap={2}>
                <HStack gap={2} vAlign="center"><LightbulbIcon aria-hidden /><Heading level={2}>Recommended</Heading></HStack>
                <List hasDividers>
                  {data.recommended_scenarios.map((r) => (
                    <ListItem
                      key={r.name}
                      label={r.name}
                      description={
                        <Text type="supporting">
                          {r.description}
                          {r.estimated_savings ? ` · saves ${formatMoneyShort(r.estimated_savings)}/yr` : ""}
                          {r.estimated_cost ? ` · costs ${formatMoneyShort(r.estimated_cost)}` : ""}
                        </Text>
                      }
                      endContent={<Button size="sm" label="Apply" isDisabled={simulate.isPending} onClick={() => apply(r)} />}
                    />
                  ))}
                </List>
              </VStack>
            </Card>
          )}
        </VStack>

        <Card aria-live="polite" aria-busy={simulate.isPending}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Before and after</Heading>
              {simulate.data && <Text type="supporting" className="capitalize">{simulate.data.scenario_type}</Text>}
            </VStack>
            {simulate.data ? (
              <ScenarioResults result={simulate.data} />
            ) : (
              <EmptyState icon={<ChartBarIcon />} title="No scenario yet" description="Pick applications and run a scenario, or apply a recommendation." />
            )}
          </VStack>
        </Card>
      </Grid>
    </VStack>
  );
}
