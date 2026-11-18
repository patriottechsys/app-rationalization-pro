import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VendorsView } from "@/components/vendors/vendors-view";
import { api, ApiError } from "@/lib/api";
import { portfolioQuery } from "@/lib/queries";
import { vendorsPath, vendorsQuery, vendorSummaryPath, vendorSummaryQuery, type Vendor, type VendorSummary } from "@/lib/queries/vendors";
import { serverJson } from "@/lib/queries/lenses.server";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Vendors" };

export default function VendorsPage({ params }: PageProps<"/portfolios/[id]/vendors">) {
  return (
    <Suspense fallback={<Skeleton height="32rem" />}>
      {params.then(({ id }) => <VendorsData id={id} />)}
    </Suspense>
  );
}

async function VendorsData({ id }: { id: string }) {
  const qc = serverQueryClient();
  const portfolio = await api.portfolio(id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  qc.setQueryData(portfolioQuery(id).queryKey, portfolio);
  void qc.query({ ...vendorsQuery(id), queryFn: () => serverJson<Vendor[]>(vendorsPath(id)) }).catch(noop);
  void qc.query({ ...vendorSummaryQuery(id), queryFn: () => serverJson<VendorSummary>(vendorSummaryPath(id)) }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <VendorsView id={id} />
    </HydrationBoundary>
  );
}
