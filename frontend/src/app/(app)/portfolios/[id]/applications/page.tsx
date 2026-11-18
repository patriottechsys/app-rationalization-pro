import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ApplicationsView } from "@/components/applications/applications-view";
import { api, ApiError } from "@/lib/api";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Applications" };

export default function ApplicationsPage({ params }: PageProps<"/portfolios/[id]/applications">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <ApplicationsData id={id} />)}
    </Suspense>
  );
}

async function ApplicationsData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...applicationsQuery(id), queryFn: () => api.applications(id) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <ApplicationsView id={id} />
    </HydrationBoundary>
  );
}
