import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { MigrationView } from "@/components/migration/migration-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { migrationPath, migrationPlanQuery, type MigrationPlan } from "@/lib/queries/migration";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Migration" };

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

export default function MigrationPage({ params }: PageProps<"/portfolios/[id]/migration">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <MigrationData id={id} />)}
    </Suspense>
  );
}

async function MigrationData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  // For an empty portfolio the planner invents demo apps; the view shows an empty state instead.
  if (portfolio.total_applications > 0) {
    void qc
      .query({
        ...migrationPlanQuery(id, "aws"),
        queryFn: async () => {
          const res = await fetch(`${API_URL}${migrationPath(id)}`, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify({ provider: "aws" }),
          });
          if (!res.ok) throw new ApiError(res.status, `Migration plan failed with ${res.status}`);
          return (await res.json()) as MigrationPlan;
        },
      })
      .catch(noop);
  }
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <MigrationView id={id} />
    </HydrationBoundary>
  );
}
