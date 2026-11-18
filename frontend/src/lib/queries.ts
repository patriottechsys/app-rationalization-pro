// TanStack Query keys and options, shared by server prefetch and client components
// so both sides use the same cache identity.
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "@/lib/http";
import type { Application, Portfolio } from "@/lib/api-types";

export const keys = {
  all: ["portfolios"] as const,
  portfolios: ["portfolios", "list"] as const,
  portfolio: (id: string) => ["portfolios", id] as const,
  applications: (id: string) => ["portfolios", id, "applications"] as const,
};

const enc = encodeURIComponent;

export const portfoliosQuery = () =>
  queryOptions({ queryKey: keys.portfolios, queryFn: ({ signal }) => getJson<Portfolio[]>("/api/portfolios", signal) });

export const portfolioQuery = (id: string) =>
  queryOptions({ queryKey: keys.portfolio(id), queryFn: ({ signal }) => getJson<Portfolio>(`/api/portfolios/${enc(id)}`, signal) });

export const applicationsQuery = (id: string) =>
  queryOptions({
    queryKey: keys.applications(id),
    queryFn: ({ signal }) => getJson<Application[]>(`/api/portfolios/${enc(id)}/applications`, signal),
  });
