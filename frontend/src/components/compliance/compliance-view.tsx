"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQueries, useSuspenseQuery } from "@tanstack/react-query";
import { ListChecksIcon, PlayIcon, ShieldCheckIcon, StackIcon } from "@phosphor-icons/react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNotify } from "@/hooks/use-notify";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { SeverityBadge, severityBar, severityText, type Severity } from "@/components/risk/severity";
import { postJson } from "@/lib/http";
import { applicationsQuery, keys, portfolioQuery } from "@/lib/queries";
import { complianceResultsQuery, compliancePaths, frameworkQuery, frameworksQuery, type Assessment } from "@/lib/queries/compliance";
import { cn } from "@/lib/utils";

// Where each framework applies; the old page grouped them into enterprise and government.
const SCOPE: Record<string, string> = {
  SOX: "Enterprise",
  "PCI-DSS": "Enterprise",
  HIPAA: "Enterprise",
  GDPR: "Enterprise",
  CJIS: "Government · Law enforcement",
  FISMA: "Government · Federal",
  StateRAMP: "Government · State cloud",
  "TX-RAMP": "Government · Texas",
};

const RISKS: Severity[] = ["critical", "high", "medium", "low"];

const average = (xs: Assessment[]) => xs.reduce((s, a) => s + a.compliance_percentage, 0) / (xs.length || 1);
// Same bands as the old page: 80% and up is in good shape, under 60% needs work.
const band = (pct: number): Severity => (pct >= 80 ? "low" : pct >= 60 ? "high" : "critical");
const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function ComplianceView({ id }: { id: string }) {
  const qc = useQueryClient();
  const notify = useNotify();
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: frameworks } = useSuspenseQuery(frameworksQuery());
  const { data: apps } = useSuspenseQuery(applicationsQuery(id));
  const results = useSuspenseQueries({ queries: frameworks.map((f) => complianceResultsQuery(id, f.name)) });
  const resultOf = (name: string) => results[frameworks.findIndex((f) => f.name === name)]?.data ?? null;

  const [selected, setSelected] = useState(() => frameworks.find((f) => resultOf(f.name))?.name ?? frameworks[0]?.name ?? "");
  const [details, setDetails] = useState<string | null>(null);

  const run = useMutation({
    mutationFn: (fw: string) => postJson(compliancePaths.results(id, fw)),
    onSuccess: (_, fw) => {
      notify.success(`${fw} assessment updated`);
      return qc.invalidateQueries({ queryKey: keys.portfolio(id) });
    },
    onError: (e, fw) => notify.error(`Could not assess against ${fw}`, e.message),
  });

  const names = new Map(apps.map((a) => [a.id, a.name]));
  const framework = frameworks.find((f) => f.name === selected);
  const result = resultOf(selected);
  const rows = [...(result?.assessments ?? [])].sort((a, b) => a.compliance_percentage - b.compliance_percentage);
  const assessed = frameworks.filter((f) => resultOf(f.name)).length;
  const running = run.isPending && run.variables === selected;

  return (
    <>
      <PageHeader
        title="Compliance"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Compliance" }]}
        lede={`${assessed} of ${frameworks.length} frameworks assessed · ${apps.length} ${apps.length === 1 ? "application" : "applications"}`}
      />

      <VStack gap={6}>
        <Card>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Frameworks</Heading>
              <Text type="supporting">Pick one to see how your applications measure up against it.</Text>
            </VStack>
            <Table hasHover>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Framework</TableHeaderCell>
                  <TableHeaderCell>Scope</TableHeaderCell>
                  <TableHeaderCell className="text-right">Requirements</TableHeaderCell>
                  <TableHeaderCell>Average compliance</TableHeaderCell>
                  <TableHeaderCell className="text-right">Last assessed</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {frameworks.map((f) => {
                  const r = resultOf(f.name);
                  const avg = r ? average(r.assessments) : null;
                  return (
                    <TableRow key={f.name} data-state={f.name === selected ? "selected" : undefined} className={cn("cursor-pointer", f.name === selected && "bg-muted")} onClick={() => setSelected(f.name)}>
                      <TableCell>
                        <button type="button" className="text-left font-medium hover:underline" aria-pressed={f.name === selected} onClick={() => setSelected(f.name)}>
                          {f.name}
                        </button>
                        <Text type="supporting" display="block" maxLines={1}>{f.description}</Text>
                      </TableCell>
                      <TableCell><Text type="supporting">{SCOPE[f.name] ?? "Other"}</Text></TableCell>
                      <TableCell className="text-right tabular-nums">{f.requirements_count}</TableCell>
                      <TableCell>
                        {avg === null ? <Text type="supporting">Not assessed</Text> : <Meter value={avg} label={`${f.name} average compliance`} />}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <Text type="supporting">{r?.assessments[0] ? date(r.assessments[0].assessed_at) : "—"}</Text>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </VStack>
        </Card>

        {framework && (
          <Card>
            <VStack gap={6}>
              <HStack gap={4} hAlign="between" vAlign="start" wrap="wrap">
                <VStack gap={1}>
                  <Heading level={2}>{framework.name} assessment</Heading>
                  <Text type="supporting">{framework.description}</Text>
                </VStack>
                <HStack gap={2}>
                  <Button icon={<ListChecksIcon />} label="Requirements" onClick={() => setDetails(framework.name)} />
                  <Button
                    variant="primary"
                    icon={<PlayIcon />}
                    label={result ? "Re-run" : "Run assessment"}
                    onClick={() => run.mutate(framework.name)}
                    isLoading={running}
                    isDisabled={run.isPending || apps.length === 0}
                  />
                </HStack>
              </HStack>

              {apps.length === 0 ? (
                <EmptyState
                  icon={<StackIcon />}
                  title="No applications to assess"
                  description="Add applications to this portfolio first."
                  actions={<Button href={`/portfolios/${id}/applications`} label="Go to applications" />}
                />
              ) : !result ? (
                <EmptyState
                  icon={<ShieldCheckIcon />}
                  title={`Not assessed against ${framework.name} yet`}
                  description={`Checks each of your ${apps.length} applications against ${framework.requirements_count} requirements. This assesses your applications; it is not a certification.`}
                />
              ) : (
                <>
                  <dl className="grid grid-cols-2 gap-6 sm:grid-cols-5">
                    <Stat value={Math.round(average(rows))} format="percent" label="Average compliance" />
                    {RISKS.map((s) => (
                      <Stat key={s} value={rows.filter((a) => a.risk_level.toLowerCase() === s).length} label={`${s[0].toUpperCase()}${s.slice(1)} risk`} valueClassName={severityText[s].split(" ")[0]} />
                    ))}
                  </dl>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHeaderCell>Application</TableHeaderCell>
                        <TableHeaderCell>Compliance</TableHeaderCell>
                        <TableHeaderCell>Level</TableHeaderCell>
                        <TableHeaderCell>Risk</TableHeaderCell>
                        <TableHeaderCell className="text-right">Compliant</TableHeaderCell>
                        <TableHeaderCell className="text-right">Partial</TableHeaderCell>
                        <TableHeaderCell className="text-right">Gaps</TableHeaderCell>
                        <TableHeaderCell className="text-right">Critical gaps</TableHeaderCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="font-medium">{names.get(a.application_id) ?? "Removed application"}</TableCell>
                          <TableCell><Meter value={a.compliance_percentage} label="Compliance" /></TableCell>
                          <TableCell><Text type="supporting">{a.compliance_level}</Text></TableCell>
                          <TableCell><SeverityBadge level={a.risk_level} /></TableCell>
                          <TableCell className="text-right tabular-nums">{a.compliant_count}</TableCell>
                          <TableCell className="text-right tabular-nums">{a.partial_count}</TableCell>
                          <TableCell className="text-right tabular-nums">{a.non_compliant_count}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {a.critical_gaps_count > 0 ? <Badge variant="error" label={a.critical_gaps_count} /> : <Text type="supporting">0</Text>}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              )}
            </VStack>
          </Card>
        )}
      </VStack>

      <Drawer isOpen={!!details} onOpenChange={(open) => !open && setDetails(null)} label={`${details ?? ""} requirements`} width="36rem" data-lenis-prevent>
        <VStack gap={6}>
          <DrawerHeader title={<span className="font-display text-display-3">{details} requirements</span>} subtitle="What each application is checked against." onOpenChange={(open) => !open && setDetails(null)} />
          {details && <FrameworkDetails name={details} />}
        </VStack>
      </Drawer>
    </>
  );
}

/** Compliance bar coloured by band, with the rounded percentage beside it. */
function Meter({ value, label }: { value: number; label: string }) {
  return (
    <HStack gap={3} vAlign="center">
      <ProgressBar value={value} label={label} isLabelHidden variant={severityBar[band(value)]} className="w-28" />
      <Text weight="semibold" hasTabularNumbers textWrap="nowrap">{Math.round(value)}%</Text>
    </HStack>
  );
}

function FrameworkDetails({ name }: { name: string }) {
  const { data, isPending, error } = useQuery(frameworkQuery(name));
  if (isPending) return <Skeleton height="16rem" />;
  if (error) return <Text as="p" type="supporting" className="text-error">Could not load the requirements: {error.message}</Text>;
  const reqs = Object.entries(data.categories).flatMap(([category, rs]) => rs.map((r) => ({ ...r, category })));
  return (
    <VStack gap={6}>
      <Text as="p" type="supporting">{data.description}</Text>
      <dl className="grid grid-cols-4 gap-4">
        {RISKS.map((s) => (
          <Stat key={s} size="sm" value={data.severity_breakdown[s[0].toUpperCase() + s.slice(1)] ?? 0} label={`${s[0].toUpperCase()}${s.slice(1)}`} />
        ))}
      </dl>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHeaderCell>Requirement</TableHeaderCell>
            <TableHeaderCell>Category</TableHeaderCell>
            <TableHeaderCell className="text-right">Severity</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reqs.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <Text weight="medium" display="block">{r.name}</Text>
                <Text type="supporting" size="xsm" display="block">{r.id} · {r.description}</Text>
              </TableCell>
              <TableCell><Text type="supporting">{r.category}</Text></TableCell>
              <TableCell className="text-right"><SeverityBadge level={r.severity} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </VStack>
  );
}
