"use client";

import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowsDownUpIcon, MagnifyingGlassIcon, PencilSimpleIcon, PlusIcon, StackIcon, TrashIcon } from "@phosphor-icons/react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { TimeBadge } from "@/components/portfolio/time-badge";
import { ApplicationForm, toFormValues } from "@/components/applications/application-form";
import { useApplicationMutations } from "@/hooks/use-application-mutations";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { formatMoney, TIME_CATEGORIES } from "@/lib/portfolio";
import type { Application, TimeCategory } from "@/lib/api-types";

type Filter = "All" | TimeCategory;
type SortKey = "cost" | "composite_score" | "name";
type Editing = { mode: "create" } | { mode: "edit"; app: Application } | null;

function SortHead({ k, sort, onSort, children, className }: { k: SortKey; sort: { key: SortKey; dir: 1 | -1 }; onSort: (k: SortKey) => void; children: React.ReactNode; className?: string }) {
  return (
    <TableHeaderCell className={className} aria-sort={sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => onSort(k)} className="inline-flex items-center gap-1 hover:text-primary">
        {children} <ArrowsDownUpIcon aria-hidden className="size-3.5 opacity-60" />
      </button>
    </TableHeaderCell>
  );
}

export function ApplicationsView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: apps } = useSuspenseQuery(applicationsQuery(id));
  const { create, update, remove } = useApplicationMutations(id);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "cost", dir: -1 });
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Application | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => filter === "All" || a.time_category === filter)
      .filter((a) => !q || [a.name, a.vendor, a.department].join(" ").toLowerCase().includes(q))
      .sort((a, b) => {
        const av = a[sort.key] ?? 0, bv = b[sort.key] ?? 0;
        return (typeof av === "string" ? av.localeCompare(String(bv)) : Number(av) - Number(bv)) * sort.dir;
      });
  }, [apps, filter, query, sort]);

  const sortBy = (key: SortKey) => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "name" ? 1 : -1 }));

  const pending = create.isPending || update.isPending;

  const addButton = <Button variant="primary" label="Add application" icon={<PlusIcon />} onClick={() => setEditing({ mode: "create" })} />;
  const closeEditor = (open: boolean) => !open && setEditing(null);

  // The drawer animates out with its children mounted: keep the last form on screen while it closes.
  const [shownEditing, setShownEditing] = useState<Editing>(null);
  if (editing && editing !== shownEditing) setShownEditing(editing);
  const [shownDeleting, setShownDeleting] = useState<Application | null>(null);
  if (deleting && deleting !== shownDeleting) setShownDeleting(deleting);

  return (
    <>
      <PageHeader
        title="Applications"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Applications" }]}
        lede={`${apps.length} ${apps.length === 1 ? "application" : "applications"} · ${formatMoney(apps.reduce((s, a) => s + a.cost, 0))} a year`}
        actions={addButton}
      />

      <Card padding={0}>
        <VStack gap={4} padding={6} paddingBlockEnd={4}>
          <VStack gap={1}>
            <Heading level={2} className="text-title">Inventory</Heading>
            <Text type="supporting">Every change re-scores the application and updates the portfolio.</Text>
          </VStack>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <TextInput
              type="search"
              label="Search applications"
              isLabelHidden
              startIcon={MagnifyingGlassIcon}
              value={query}
              onChange={setQuery}
              placeholder="Search name, vendor, department"
              width="20rem"
            />
            <SegmentedControl size="sm" label="Filter by TIME category" value={filter} onChange={(v) => setFilter(v as Filter)}>
              {(["All", ...TIME_CATEGORIES] as Filter[]).map((c) => (
                <SegmentedControlItem key={c} value={c} label={`${c} ${c === "All" ? apps.length : apps.filter((a) => a.time_category === c).length}`} />
              ))}
            </SegmentedControl>
          </HStack>
        </VStack>

        {apps.length === 0 ? (
          <VStack paddingBlock={10} className="border-t border-border">
            <EmptyState
              icon={<StackIcon className="size-8" />}
              title="No applications yet"
              description="Add the first one. It is scored and placed in a TIME category as soon as you save."
              actions={addButton}
            />
          </VStack>
        ) : (
          <Table hasHover>
            <TableHeader>
              <TableRow isHeaderRow>
                <SortHead k="name" sort={sort} onSort={sortBy} className="pl-6">Application</SortHead>
                <TableHeaderCell>Department</TableHeaderCell>
                <TableHeaderCell>TIME</TableHeaderCell>
                <SortHead k="composite_score" sort={sort} onSort={sortBy} className="text-right">Score</SortHead>
                <SortHead k="cost" sort={sort} onSort={sortBy} className="text-right">Annual cost</SortHead>
                <TableHeaderCell className="w-12 pr-6"><span className="sr-only">Actions</span></TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-secondary">No applications match. Clear the search or pick another category.</TableCell>
                </TableRow>
              ) : (
                rows.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="pl-6">
                      <Text weight="medium" display="block">{a.name}</Text>
                      <Text size="sm" color="secondary" display="block">{a.vendor ?? "No vendor"}</Text>
                    </TableCell>
                    <TableCell>{a.department ?? "—"}</TableCell>
                    <TableCell><TimeBadge category={a.time_category} /></TableCell>
                    <TableCell className="text-right tabular-nums">{a.composite_score?.toFixed(1) ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoney(a.cost)}</TableCell>
                    <TableCell className="pr-6">
                      <MoreMenu
                        size="sm"
                        alignment="end"
                        label={`Actions for ${a.name}`}
                        items={[
                          { label: "Edit", icon: <PencilSimpleIcon />, onClick: () => setEditing({ mode: "edit", app: a }) },
                          { label: "Delete", icon: <TrashIcon />, variant: "destructive", onClick: () => setDeleting(a) },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <Drawer isOpen={!!editing} onOpenChange={closeEditor} width="36rem" label={shownEditing?.mode === "edit" ? `Edit ${shownEditing.app.name}` : "Add application"} data-lenis-prevent>
        {shownEditing && (
          <Layout
            header={
              <DrawerHeader
                title={<span className="font-display text-display-3">{shownEditing.mode === "edit" ? `Edit ${shownEditing.app.name}` : "Add application"}</span>}
                subtitle="Saving re-runs the scoring engine for this application."
                onOpenChange={closeEditor}
              />
            }
            content={
              <LayoutContent>
                <ApplicationForm
                  key={shownEditing.mode === "edit" ? shownEditing.app.id : "new"}
                  mode={shownEditing.mode}
                  initial={shownEditing.mode === "edit" ? toFormValues(shownEditing.app) : undefined}
                  pending={pending}
                  onCancel={() => setEditing(null)}
                  onSubmit={(value) =>
                    shownEditing.mode === "edit"
                      ? update.mutate({ id: shownEditing.app.id, value }, { onSuccess: () => setEditing(null) })
                      : create.mutate(value, { onSuccess: () => setEditing(null) })
                  }
                />
              </LayoutContent>
            }
          />
        )}
      </Drawer>

      <AlertDialog
        isOpen={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${shownDeleting?.name ?? "application"}?`}
        description="It is removed from this portfolio and its totals. This cannot be undone."
        cancelLabel="Keep it"
        actionLabel="Delete"
        onAction={() => {
          if (deleting) remove.mutate(deleting);
          setDeleting(null);
        }}
      />
    </>
  );
}
