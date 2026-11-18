"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/site/page-header";
import { PortfolioOverview } from "@/components/portfolio/overview";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";

/** Reads the hydrated portfolio and applications from the query cache. */
export function OverviewView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: apps } = useSuspenseQuery(applicationsQuery(id));
  return (
    <>
      <PageHeader
        title="Overview"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name }]}
        lede={portfolio.organization ?? undefined}
      />
      <PortfolioOverview portfolio={portfolio} apps={apps} />
    </>
  );
}
