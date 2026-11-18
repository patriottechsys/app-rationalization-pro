import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { BenchmarkView } from "@/components/benchmark/benchmark-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { benchmarkPath, benchmarkQuery, reportOrNull } from "@/lib/queries/benchmark";
import { serverJson } from "@/lib/queries/lenses.server";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Benchmark" };

export default function BenchmarkPage({ params }: PageProps<"/portfolios/[id]/benchmark">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <BenchmarkData id={id} />)}
    </Suspense>
  );
}

async function BenchmarkData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...benchmarkQuery(id), queryFn: () => reportOrNull(serverJson(benchmarkPath(id))) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <BenchmarkView id={id} />
    </HydrationBoundary>
  );
}
