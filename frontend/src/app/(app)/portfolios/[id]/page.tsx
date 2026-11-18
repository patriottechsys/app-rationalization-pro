import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Grid } from "@astryxdesign/core/Grid";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/VStack";
import { OverviewView } from "@/components/portfolio/overview-view";
import { api, ApiError } from "@/lib/api";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Portfolio overview" };

export default function OverviewPage({ params }: PageProps<"/portfolios/[id]">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      {params.then(({ id }) => <OverviewData id={id} />)}
    </Suspense>
  );
}

async function OverviewData({ id }: { id: string }) {
  const qc = serverQueryClient();
  // Await the portfolio so an unknown id renders the not-found page; stream the applications.
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...applicationsQuery(id), queryFn: () => api.applications(id) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <OverviewView id={id} />
    </HydrationBoundary>
  );
}

function OverviewSkeleton() {
  return (
    <VStack aria-busy="true" aria-label="Loading portfolio" className="gap-section">
      <Skeleton width="18rem" height="3.5rem" />
      <Skeleton height="7rem" />
      <Grid className="gap-section lg:grid-cols-[1.5fr_1fr]">
        <Skeleton height="24rem" />
        <Skeleton height="24rem" />
      </Grid>
    </VStack>
  );
}
