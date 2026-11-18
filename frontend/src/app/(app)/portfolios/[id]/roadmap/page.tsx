import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { RoadmapView } from "@/components/roadmap/roadmap-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { roadmapPath, roadmapQuery, type Roadmap } from "@/lib/queries/roadmap";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Roadmap" };

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

export default function RoadmapPage({ params }: PageProps<"/portfolios/[id]/roadmap">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <RoadmapData id={id} />)}
    </Suspense>
  );
}

async function RoadmapData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  // The engine answers 400 for an empty portfolio; the view shows an empty state instead.
  if (portfolio.total_applications > 0) {
    void qc
      .query({
        ...roadmapQuery(id),
        queryFn: async () => {
          const res = await fetch(`${API_URL}${roadmapPath(id)}`, { headers: { Accept: "application/json" } });
          if (!res.ok) throw new ApiError(res.status, `Roadmap failed with ${res.status}`);
          return (await res.json()) as Roadmap;
        },
      })
      .catch(noop);
  }
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <RoadmapView id={id} />
    </HydrationBoundary>
  );
}
