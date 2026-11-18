import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { WhatIfView } from "@/components/whatif/whatif-view";
import { api, ApiError } from "@/lib/api";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { whatifPath, whatifQuery, type WhatIfOverview } from "@/lib/queries/whatif";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "What-If" };

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

export default function WhatIfPage({ params }: PageProps<"/portfolios/[id]/whatif">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <WhatIfData id={id} />)}
    </Suspense>
  );
}

async function WhatIfData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  // The engine answers 400 for an empty portfolio; the view shows an empty state instead.
  if (portfolio.total_applications > 0) {
    void qc.query({ ...applicationsQuery(id), queryFn: () => api.applications(id) }).catch(noop);
    void qc
      .query({
        ...whatifQuery(id),
        queryFn: async () => {
          const res = await fetch(`${API_URL}${whatifPath(id)}`, { headers: { Accept: "application/json" } });
          if (!res.ok) throw new ApiError(res.status, `What-If scenarios failed with ${res.status}`);
          return (await res.json()) as WhatIfOverview;
        },
      })
      .catch(noop);
  }
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <WhatIfView id={id} />
    </HydrationBoundary>
  );
}
