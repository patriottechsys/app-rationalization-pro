"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BuildingsIcon, CheckCircleIcon, DownloadSimpleIcon, PlusIcon, ShieldWarningIcon, TrashIcon, XCircleIcon } from "@phosphor-icons/react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { VendorForm } from "@/components/vendors/vendor-form";
import { useVendorMutations } from "@/components/vendors/use-vendor-mutations";
import { portfolioQuery } from "@/lib/queries";
import { vendorsQuery, vendorSummaryQuery, type Vendor, type VendorAssessment } from "@/lib/queries/vendors";
import { VENDOR_TIERS } from "@/lib/schemas/vendors";
import { formatMoney } from "@/lib/portfolio";

const TierChart = dynamic(() => import("@/components/vendors/tier-chart").then((m) => m.TierChart), {
  ssr: false,
  loading: () => <Skeleton className="aspect-4/3" />,
});

type Tier = (typeof VENDOR_TIERS)[number];
const label = (s: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ") : "—");
const date = (s: string | null) => (s ? new Date(`${s}T00:00:00`).toLocaleDateString("en-US", { dateStyle: "medium" }) : "—");
const statusColor = (s: string | null) => (s === "probation" ? "red" : s === "active" || !s ? "default" : "gray");

/** Same columns as the old export, with quotes escaped. */
function exportCsv(vendors: Vendor[]) {
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["Name", "Tier", "Status", "Annual Spend", "Contract End"], ...vendors.map((v) => [v.name, v.tier, v.status, v.annual_spend, v.contract_end])];
  const url = URL.createObjectURL(new Blob([lines.map((l) => l.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "vendors.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

export function VendorsView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: vendors } = useSuspenseQuery(vendorsQuery(id));
  const { data: summary } = useSuspenseQuery(vendorSummaryQuery(id));
  const { create, remove, assess } = useVendorMutations(id);

  const [tier, setTier] = useState<"all" | Tier>("all");
  const [metric, setMetric] = useState<"spend" | "count">("spend");
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Vendor | null>(null);
  const [deleting, setDeleting] = useState<Vendor | null>(null);

  const rows = vendors.filter((v) => tier === "all" || (v.tier ?? "tactical") === tier).sort((a, b) => (b.annual_spend ?? 0) - (a.annual_spend ?? 0));
  const open = (v: Vendor) => {
    assess.reset();
    setSelected(v);
  };
  const addButton = <Button variant="primary" label="Add vendor" icon={<PlusIcon />} onClick={() => setAdding(true)} />;

  return (
    <>
      <PageHeader
        title="Vendors"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Vendors" }]}
        lede={vendors.length ? `${vendors.length} ${vendors.length === 1 ? "vendor" : "vendors"} · ${formatMoney(summary.total_spend)} a year` : undefined}
        actions={vendors.length > 0 && (
          <>
            <Button label="Export CSV" icon={<DownloadSimpleIcon />} onClick={() => exportCsv(vendors)} />
            {addButton}
          </>
        )}
      />

      {vendors.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BuildingsIcon />}
            title="No vendors yet"
            description="Add the vendors behind this portfolio to track spend, contracts and risk."
            actions={addButton}
          />
        </Card>
      ) : (
        <VStack gap={5}>
          <Card padding={0}>
            <dl className="grid grid-cols-1 divide-border sm:grid-cols-3 sm:divide-x">
              <Stat className="p-6" value={summary.total_vendors} label="Vendors" />
              <Stat className="p-6" value={summary.total_spend} format="money" label="Annual spend" />
              <Stat className="p-6" value={summary.expiring_contracts.length} label="Contracts ending within 180 days" />
            </dl>
          </Card>

          {summary.expiring_contracts.length > 0 && (
            <Panel title="Contracts ending soon" description="Soonest first.">
              <List hasDividers edge="flush">
                {summary.expiring_contracts.map((c) => (
                  <ListItem
                    key={c.vendor_id}
                    label={c.vendor_name}
                    description={date(c.contract_end)}
                    endContent={
                      <HStack gap={3} vAlign="center">
                        <Token size="sm" label={`${c.days_remaining} days`} color={c.days_remaining < 30 ? "red" : "default"} />
                        <Text hasTabularNumbers className="w-28 text-right">{formatMoney(c.annual_spend ?? 0)}</Text>
                      </HStack>
                    }
                  />
                ))}
              </List>
            </Panel>
          )}

          <Grid gap={5} className="lg:grid-cols-5">
            <Panel title="All vendors" description="Select a vendor for details and a risk assessment." className="lg:col-span-3">
              <SegmentedControl size="sm" label="Filter by tier" value={tier} onChange={(v) => setTier(v as "all" | Tier)}>
                {(["all", ...VENDOR_TIERS] as const).map((t) => (
                  <SegmentedControlItem key={t} value={t} label={`${label(t)} ${t === "all" ? vendors.length : vendors.filter((v) => (v.tier ?? "tactical") === t).length}`} />
                ))}
              </SegmentedControl>
              <Table hasHover>
                <TableHeader>
                  <TableRow isHeaderRow>
                    <TableHeaderCell>Vendor</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Contract ends</TableHeaderCell>
                    <TableHeaderCell className="text-right">Annual spend</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="py-12 text-center text-secondary">No vendors in this tier.</TableCell></TableRow>
                  ) : rows.map((v) => (
                    <TableRow key={v.id} tabIndex={0} className="cursor-pointer" onClick={() => open(v)} onKeyDown={(e) => e.key === "Enter" && open(v)}>
                      <TableCell>
                        <VStack gap={0.5}>
                          <Text weight="medium">{v.name}</Text>
                          <Text type="supporting">{label(v.tier ?? "tactical")}</Text>
                        </VStack>
                      </TableCell>
                      <TableCell><Token size="sm" label={label(v.status ?? "active")} color={statusColor(v.status)} /></TableCell>
                      <TableCell>{date(v.contract_end)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoney(v.annual_spend ?? 0)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>
            <Panel title="By tier" className="lg:col-span-2">
              <SegmentedControl size="sm" label="Chart metric" value={metric} onChange={(v) => setMetric(v as "spend" | "count")}>
                <SegmentedControlItem value="spend" label="Spend" />
                <SegmentedControlItem value="count" label="Vendors" />
              </SegmentedControl>
              <TierChart vendors={vendors} metric={metric} />
            </Panel>
          </Grid>
        </VStack>
      )}

      <Drawer isOpen={adding} onOpenChange={setAdding} label="Add vendor" width="42rem" purpose="form" data-lenis-prevent="">
        <DrawerHeader title="Add vendor" subtitle="Only the name is required." onOpenChange={setAdding} />
        {adding && <VendorForm pending={create.isPending} onCancel={() => setAdding(false)} onSubmit={(v) => create.mutate(v, { onSuccess: () => setAdding(false) })} />}
      </Drawer>

      <Drawer isOpen={!!selected} onOpenChange={(o) => !o && setSelected(null)} label={selected?.name ?? "Vendor"} width="28rem" data-lenis-prevent="">
        {selected && (
          <VStack gap={6}>
            <DrawerHeader
              title={selected.name}
              subtitle={`${label(selected.tier ?? "tactical")} · ${label(selected.status ?? "active")}`}
              onOpenChange={(o) => !o && setSelected(null)}
            />
            <Details title="Financials" rows={[
              ["Annual spend", formatMoney(selected.annual_spend ?? 0)],
              ["Years in business", selected.years_in_business ?? "—"],
              ["Financial rating", selected.financial_rating ?? "—"],
              ["Publicly traded", selected.publicly_traded ? "Yes" : "No"],
            ]} />
            <Details title="Contract" rows={[
              ["Start", date(selected.contract_start)],
              ["End", date(selected.contract_end)],
              ["Type", label(selected.contract_type)],
            ]} />
            <Details title="Security and compliance" rows={[
              ["Security score", selected.security_score != null ? `${selected.security_score} / 100` : "—"],
              ["SLA uptime", `${selected.sla_uptime ?? 99}%`],
              ["Last security audit", date(selected.last_security_audit)],
              ["DR plan", <YesNo key="dr" yes={!!selected.has_dr_plan} good />],
              ["Incident history", <YesNo key="inc" yes={!!selected.has_incident_history} good={false} />],
              ["Compliances", selected.compliances?.length ? selected.compliances.join(", ") : "None recorded"],
            ]} />
            {assess.data && assess.variables?.id === selected.id && <Assessment a={assess.data} />}
            <HStack gap={2}>
              <Button variant="primary" label="Assess risk" icon={<ShieldWarningIcon />} isLoading={assess.isPending} onClick={() => assess.mutate(selected)} />
              <Button label="Delete" icon={<TrashIcon />} onClick={() => setDeleting(selected)} />
            </HStack>
          </VStack>
        )}
      </Drawer>

      <AlertDialog
        isOpen={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "vendor"}?`}
        description="The vendor and its assessments are removed from this portfolio. This cannot be undone."
        cancelLabel="Keep it"
        actionLabel="Delete"
        isActionLoading={remove.isPending}
        onAction={() => deleting && remove.mutate(deleting, { onSuccess: () => setSelected(null), onSettled: () => setDeleting(null) })}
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

function Details({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <VStack as="section" gap={2}>
      <Text type="label" color="secondary">{title}</Text>
      <VStack as="dl" gap={2}>
        {rows.map(([k, v]) => (
          <HStack key={k} gap={4} hAlign="between" className="text-sm">
            <dt className="text-secondary">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </HStack>
        ))}
      </VStack>
    </VStack>
  );
}

function YesNo({ yes, good }: { yes: boolean; good: boolean }) {
  const Icon = yes === good ? CheckCircleIcon : XCircleIcon;
  return <HStack as="span" gap={1} vAlign="center"><Icon aria-hidden className={yes === good ? "text-accent" : "text-error"} />{yes ? "Yes" : "No"}</HStack>;
}

function Assessment({ a }: { a: VendorAssessment }) {
  const scores: [string, number][] = [
    ["Financial", a.financial_risk_score],
    ["Security", a.security_risk_score],
    ["Operational", a.operational_risk_score],
    ["Compliance", a.compliance_risk_score],
    ["Strategic", a.strategic_risk_score],
    ["Concentration", a.concentration_risk_score],
  ];
  return (
    <Card>
      <VStack as="section" gap={3}>
        <HStack gap={2} hAlign="between" vAlign="center">
          <Text type="label" color="secondary">Risk assessment</Text>
          <Token size="sm" label={label(a.overall_risk_level)} color={a.overall_risk_level === "high" || a.overall_risk_level === "critical" ? "red" : "default"} />
        </HStack>
        <Text as="p" className="font-display text-stat-sm">{a.overall_risk_score.toFixed(1)} <Text type="supporting">overall</Text></Text>
        <Grid columns={3} gap={3}>
          {scores.map(([k, v]) => (
            <VStack key={k} gap={0.5}>
              <Text type="supporting">{k}</Text>
              <Text weight="medium" hasTabularNumbers>{v.toFixed(1)}</Text>
            </VStack>
          ))}
        </Grid>
        {!!a.recommendations?.length && (
          <List listStyle="disc" density="compact">
            {a.recommendations.map((r) => <ListItem key={r} label={<Text>{r}</Text>} />)}
          </List>
        )}
      </VStack>
    </Card>
  );
}
