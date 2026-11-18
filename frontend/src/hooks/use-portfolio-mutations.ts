"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postJson } from "@/lib/http";
import { keys } from "@/lib/queries";
import type { Portfolio } from "@/lib/api-types";

const enc = encodeURIComponent;

/** Creates the demo portfolio and scores it in one step. Resolves to the new portfolio id. */
export function useCreateDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { portfolio } = await postJson<{ portfolio: Portfolio }>("/api/demo/create");
      await postJson(`/api/portfolios/${enc(portfolio.id)}/analyze`);
      return portfolio.id;
    },
    // Returning the promise keeps the mutation pending until the list has refetched.
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.portfolios }),
  });
}

/** Re-scores every application in a portfolio and refreshes its cached data. */
export function useRunAnalysis(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => postJson(`/api/portfolios/${enc(portfolioId)}/analyze`),
    // Detail and applications share the keys.portfolio(id) prefix; the list shows totals too.
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: keys.portfolio(portfolioId) }),
        qc.invalidateQueries({ queryKey: keys.portfolios }),
      ]),
  });
}

export function useCreatePortfolio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; organization?: string }) => postJson<Portfolio>("/api/portfolios", input),
    onSuccess: (portfolio) => {
      qc.setQueryData(keys.portfolio(portfolio.id), portfolio);
      return qc.invalidateQueries({ queryKey: keys.portfolios });
    },
  });
}
