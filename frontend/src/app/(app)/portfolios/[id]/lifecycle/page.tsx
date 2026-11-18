import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { LifecycleView } from "@/components/lifecycle/lifecycle-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { lifecycleAppsQuery, lifecycleSummaryQuery, serverGet, sunsetPlansQuery, transitionsQuery } from "@/lib/queries/lifecycle";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Lifecycle" };

export default function LifecyclePage({ params }: PageProps<"/portfolios/[id]/lifecycle">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <LifecycleData id={id} />)}
    </Suspense>
  );
}

async function LifecycleData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query(lifecycleSummaryQuery(id, serverGet)).catch(noop);
  void qc.query(lifecycleAppsQuery(id, serverGet)).catch(noop);
  void qc.query(transitionsQuery(id, serverGet)).catch(noop);
  void qc.query(sunsetPlansQuery(id, serverGet)).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <LifecycleView id={id} />
    </HydrationBoundary>
  );
}
