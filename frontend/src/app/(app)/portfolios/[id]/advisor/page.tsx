import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { AdvisorView } from "@/components/advisor/advisor-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Advisor" };

export default function AdvisorPage({ params }: PageProps<"/portfolios/[id]/advisor">) {
  return (
    <Suspense fallback={<Skeleton height="40rem" />}>
      {params.then(({ id }) => <AdvisorData id={id} />)}
    </Suspense>
  );
}

// The chat session itself starts in the browser: Flask keeps its id in the session cookie.
async function AdvisorData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <AdvisorView id={id} />
    </HydrationBoundary>
  );
}
