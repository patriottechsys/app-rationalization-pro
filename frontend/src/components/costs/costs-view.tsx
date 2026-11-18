"use client";

import dynamic from "next/dynamic";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CalculatorIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { useNotify } from "@/hooks/use-notify";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { postJson } from "@/lib/http";
import { portfolioQuery } from "@/lib/queries";
import { costAnalysisQuery, costsPath, type CostAnalysis } from "@/lib/queries/costs";
import { formatMoney } from "@/lib/portfolio";

const CostBarsChart = dynamic(() => import("@/components/costs/cost-bars-chart").then((m) => m.CostBarsChart), {
  ssr: false,
  loading: () => <Skeleton height="16rem" />,
});

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function CostsView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: a } = useSuspenseQuery(costAnalysisQuery(id));
  const qc = useQueryClient();
  const notify = useNotify();
  const run = useMutation({
    mutationFn: () => postJson<{ analysis: CostAnalysis }>(costsPath(id)),
    onSuccess: () => {
      notify.success("Cost analysis updated");
      return qc.invalidateQueries({ queryKey: costAnalysisQuery(id).queryKey });
    },
    onError: (e) => notify.error("Could not run the cost analysis", e.message),
  });

  const runButton = (
    <Button variant="primary" icon={<CalculatorIcon />} label={a ? "Re-run analysis" : "Run analysis"} onClick={() => run.mutate()} isLoading={run.isPending} />
  );

  return (
    <>
      <PageHeader
        title="Costs"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Costs" }]}
        lede={a?.analyzed_at ? `Analyzed ${new Date(a.analyzed_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : undefined}
        actions={a ? runButton : undefined}
      />
      {a ? <Analysis a={a} /> : (
        <Card>
          <EmptyState icon={<CalculatorIcon />} title="No cost analysis yet" description="Run one to find hidden costs, savings and where to start." actions={runButton} />
        </Card>
      )}
    </>
  );
}

function Analysis({ a }: { a: CostAnalysis }) {
  const components = Object.entries(a.component_breakdown ?? {}).map(([k, v]) => ({ label: cap(k), value: v }));
  const departments = (a.department_allocation?.departments ?? []).map((d) => ({
    label: d.department,
    value: d.total_cost,
    notes: [`${d.app_count} ${d.app_count === 1 ? "app" : "apps"} · value ${d.avg_value.toFixed(1)} · health ${d.avg_health.toFixed(1)}`, d.applications.join(", ")],
  }));
  const hidden = a.hidden_cost_categories ?? [];
  const wins = a.quick_wins ?? [];
  const opps = a.top_opportunities ?? [];

  return (
    <VStack className="gap-section">
      <Card padding={0}>
        <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
          <Stat className="p-6" value={a.total_portfolio_cost ?? 0} format="money" label="Total cost of ownership" />
          <Stat className="p-6" value={a.hidden_costs_total ?? 0} format="money" label="Hidden costs" />
          <Stat className="p-6" value={a.potential_savings ?? 0} format="money" label="Potential savings" />
          <Stat className="p-6" value={a.savings_percentage ?? 0} format="percent" decimals={1} label="Of spend recoverable" />
        </dl>
      </Card>

      <Grid columns={{ minWidth: 360, max: 2 }} gap={5}>
        <Panel title="Cost of ownership by component" description="Licensing, labor, infrastructure and the rest.">
          {components.length ? <CostBarsChart data={components} /> : <NoData />}
        </Panel>
        <Panel title="Cost by department" description="Hover a bar for its applications.">
          {departments.length ? <CostBarsChart data={departments} /> : <NoData />}
        </Panel>
      </Grid>

      <Panel title="Hidden costs" description={`${formatMoney(a.hidden_costs_total ?? 0)} a year that the budget lines do not show.`}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Category</TableHeaderCell>
              <TableHeaderCell className="text-right">Estimated cost</TableHeaderCell>
              <TableHeaderCell className="text-right">Potential savings</TableHeaderCell>
              <TableHeaderCell>Recommendation</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {hidden.length === 0 ? <EmptyRow cols={4}>No hidden costs identified.</EmptyRow> : hidden.map((h) => (
              <TableRow key={h.category}>
                <TableCell>
                  <Text weight="medium" display="block">{h.category}</Text>
                  <Text type="supporting" display="block">{h.description}{h.affected_apps != null && ` · ${h.affected_apps} ${h.affected_apps === 1 ? "app" : "apps"}`}</Text>
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(h.estimated_annual_cost)}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{formatMoney(h.potential_savings)}</TableCell>
                <TableCell><Text type="supporting">{h.recommendation}</Text></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>

      {wins.length > 0 && (
        <Panel title="Quick wins" description="Savings available with little effort.">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Opportunity</TableHeaderCell>
                <TableHeaderCell className="text-right">Applications</TableHeaderCell>
                <TableHeaderCell>Effort</TableHeaderCell>
                <TableHeaderCell className="text-right">Potential savings</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wins.map((w) => (
                <TableRow key={w.opportunity}>
                  <TableCell className="font-medium">{w.opportunity}</TableCell>
                  <TableCell className="text-right tabular-nums">{w.app_count}</TableCell>
                  <TableCell><Token size="sm" label={w.effort} /></TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatMoney(w.potential_savings)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}

      <Panel title="Optimization roadmap" description="Opportunities in priority order.">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Priority</TableHeaderCell>
              <TableHeaderCell>Opportunity</TableHeaderCell>
              <TableHeaderCell className="text-right">Potential savings</TableHeaderCell>
              <TableHeaderCell>Effort</TableHeaderCell>
              <TableHeaderCell>Timeframe</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {opps.length === 0 ? <EmptyRow cols={5}>No opportunities identified.</EmptyRow> : opps.map((o) => (
              <TableRow key={o.category}>
                <TableCell>
                  <Token size="sm" color={o.priority === 1 ? "red" : o.priority === 2 ? "gray" : "default"} label={`P${o.priority}`} />
                </TableCell>
                <TableCell className="font-medium">{o.category}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{formatMoney(o.potential_savings)}</TableCell>
                <TableCell>{o.effort}</TableCell>
                <TableCell>{o.timeframe}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </VStack>
  );
}

function Panel({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <Card>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>{title}</Heading>
          <Text type="supporting">{description}</Text>
        </VStack>
        {children}
      </VStack>
    </Card>
  );
}

function NoData() {
  return <Text as="p" type="supporting" justify="center" className="py-12">No data in this analysis.</Text>;
}

function EmptyRow({ cols, children }: { cols: number; children: string }) {
  return (
    <TableRow>
      <TableCell colSpan={cols} className="py-12 text-center"><Text type="supporting">{children}</Text></TableCell>
    </TableRow>
  );
}
