import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { CostsView } from "@/components/costs/costs-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { costAnalysisQuery, costsPath, nullOn404, type CostAnalysis } from "@/lib/queries/costs";
import { serverJson } from "@/lib/queries/lenses.server";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Costs" };

export default function CostsPage({ params }: PageProps<"/portfolios/[id]/costs">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <CostsData id={id} />)}
    </Suspense>
  );
}

async function CostsData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...costAnalysisQuery(id), queryFn: () => nullOn404(serverJson<CostAnalysis>(costsPath(id))) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <CostsView id={id} />
    </HydrationBoundary>
  );
}
