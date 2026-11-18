import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { BudgetView } from "@/components/budget/budget-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { budgetBody, budgetPath, budgetQuery, DEFAULT_BUDGET, type BudgetResult } from "@/lib/queries/budget";
import { serverJson } from "@/lib/queries/lenses.server";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Budget" };

export default function BudgetPage({ params }: PageProps<"/portfolios/[id]/budget">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <BudgetData id={id} />)}
    </Suspense>
  );
}

async function BudgetData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  if (portfolio.total_applications > 0) {
    void qc
      .query({ ...budgetQuery(id, DEFAULT_BUDGET), queryFn: () => serverJson<BudgetResult>(budgetPath(id), budgetBody(DEFAULT_BUDGET)) })
      .catch(noop);
  }
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <BudgetView id={id} />
    </HydrationBoundary>
  );
}
