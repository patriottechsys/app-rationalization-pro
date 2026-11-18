import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TechDebtView } from "@/components/tech-debt/tech-debt-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { serverJson } from "@/lib/queries/lenses.server";
import { debtRoadmapQuery, debtSummaryQuery, debtTrendsQuery, techDebtPaths, TREND_DAYS, type DebtRoadmap, type DebtSummary, type DebtTrends } from "@/lib/queries/tech-debt";
import { defaultRoadmapParams } from "@/lib/schemas/tech-debt";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Tech debt" };

export default function TechDebtPage({ params }: PageProps<"/portfolios/[id]/tech-debt">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <TechDebtData id={id} />)}
    </Suspense>
  );
}

async function TechDebtData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...debtSummaryQuery(id), queryFn: () => serverJson<DebtSummary>(techDebtPaths.summary(id)) }).catch(noop);
  void qc.query({ ...debtRoadmapQuery(id, defaultRoadmapParams), queryFn: () => serverJson<DebtRoadmap>(techDebtPaths.roadmap(id, defaultRoadmapParams)) }).catch(noop);
  void qc.query({ ...debtTrendsQuery(id, TREND_DAYS), queryFn: () => serverJson<DebtTrends>(techDebtPaths.trends(id, TREND_DAYS)) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <TechDebtView id={id} />
    </HydrationBoundary>
  );
}
