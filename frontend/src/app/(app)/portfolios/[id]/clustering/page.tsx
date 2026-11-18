import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ClusteringView } from "@/components/clustering/clustering-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Clustering" };

export default function ClusteringPage({ params }: PageProps<"/portfolios/[id]/clustering">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <ClusteringData id={id} />)}
    </Suspense>
  );
}

// Only the portfolio is prefetched: clustering is a POST the client runs on load.
async function ClusteringData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <ClusteringView id={id} />
    </HydrationBoundary>
  );
}
