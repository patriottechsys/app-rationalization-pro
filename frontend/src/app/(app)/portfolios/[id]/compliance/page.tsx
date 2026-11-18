import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ComplianceView } from "@/components/compliance/compliance-view";
import { api, ApiError } from "@/lib/api";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { complianceResultsQuery, compliancePaths, frameworksQuery, type ComplianceResults, type Framework } from "@/lib/queries/compliance";
import { serverJson } from "@/lib/queries/lenses.server";
import { nullOn } from "@/lib/queries/risk";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Compliance" };

export default function CompliancePage({ params }: PageProps<"/portfolios/[id]/compliance">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <ComplianceData id={id} />)}
    </Suspense>
  );
}

async function ComplianceData({ id }: { id: string }) {
  const qc = serverQueryClient();
  // The framework list is static and small; awaiting it lets every framework's results prefetch in parallel.
  const [portfolio, frameworks] = await Promise.all([
    api.portfolio(id).catch((e) => {
      if (e instanceof ApiError && e.status === 404) notFound();
      throw e;
    }),
    qc.fetchQuery({ ...frameworksQuery(), queryFn: () => serverJson<Framework[]>(compliancePaths.frameworks) }),
  ]);
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...applicationsQuery(id), queryFn: () => api.applications(id) }).catch(noop);
  for (const fw of frameworks) {
    void qc
      .query({ ...complianceResultsQuery(id, fw.name), queryFn: () => serverJson<ComplianceResults>(compliancePaths.results(id, fw.name)).catch(nullOn(404)) })
      .catch(noop);
  }
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <ComplianceView id={id} />
    </HydrationBoundary>
  );
}
