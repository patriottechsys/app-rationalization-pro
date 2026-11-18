import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { RiskView } from "@/components/risk/risk-view";
import { api, ApiError } from "@/lib/api";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { serverJson } from "@/lib/queries/lenses.server";
import { nullOn, riskPaths, riskQuery, type RiskFull } from "@/lib/queries/risk";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Risk" };

export default function RiskPage({ params }: PageProps<"/portfolios/[id]/risk">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <RiskData id={id} />)}
    </Suspense>
  );
}

async function RiskData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...riskQuery(id), queryFn: () => serverJson<RiskFull>(riskPaths.full(id)).catch(nullOn(400)) }).catch(noop);
  void qc.query({ ...applicationsQuery(id), queryFn: () => api.applications(id) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <RiskView id={id} />
    </HydrationBoundary>
  );
}
