import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { DependenciesView } from "@/components/dependencies/dependencies-view";
import { api, ApiError } from "@/lib/api";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { dependenciesQuery, serverGet } from "@/lib/queries/dependencies";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Dependencies" };

export default function DependenciesPage({ params }: PageProps<"/portfolios/[id]/dependencies">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <DependenciesData id={id} />)}
    </Suspense>
  );
}

async function DependenciesData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...applicationsQuery(id), queryFn: () => api.applications(id) }).catch(noop);
  void qc.query(dependenciesQuery(id, serverGet)).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <DependenciesView id={id} />
    </HydrationBoundary>
  );
}
