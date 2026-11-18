import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { RiskHeatmapView } from "@/components/risk-heatmap/risk-heatmap-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { serverJson } from "@/lib/queries/lenses.server";
import { riskHeatmapPath, riskHeatmapQuery, type RiskHeatmap } from "@/lib/queries/risk-heatmap";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Risk heat map" };

export default function RiskHeatmapPage({ params }: PageProps<"/portfolios/[id]/risk-heatmap">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <RiskHeatmapData id={id} />)}
    </Suspense>
  );
}

async function RiskHeatmapData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...riskHeatmapQuery(id), queryFn: () => serverJson<RiskHeatmap>(riskHeatmapPath(id)) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <RiskHeatmapView id={id} />
    </HydrationBoundary>
  );
}
