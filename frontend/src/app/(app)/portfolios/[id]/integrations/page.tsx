import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { IntegrationsView } from "@/components/integrations/integrations-view";
import { api, ApiError } from "@/lib/api";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { integrationsQuery, serverGet } from "@/lib/queries/integrations";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Integrations" };

export default function IntegrationsPage({ params }: PageProps<"/portfolios/[id]/integrations">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <IntegrationsData id={id} />)}
    </Suspense>
  );
}

async function IntegrationsData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...applicationsQuery(id), queryFn: () => api.applications(id) }).catch(noop);
  void qc.query(integrationsQuery(id, serverGet)).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <IntegrationsView id={id} />
    </HydrationBoundary>
  );
}
