import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ExecutiveView } from "@/components/executive/executive-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { executiveQuery, fetchExecutiveOnServer } from "@/lib/queries/executive";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Executive summary" };

export default function ExecutivePage({ params }: PageProps<"/portfolios/[id]/executive-dashboard">) {
  return (
    <Suspense fallback={<Skeleton height="40rem" />}>
      {params.then(({ id }) => <ExecutiveData id={id} />)}
    </Suspense>
  );
}

async function ExecutiveData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...executiveQuery(id), queryFn: () => fetchExecutiveOnServer(id) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <ExecutiveView id={id} />
    </HydrationBoundary>
  );
}
