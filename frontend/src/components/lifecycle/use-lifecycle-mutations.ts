"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNotify } from "@/hooks/use-notify";
import { postJson } from "@/lib/http";
import { lifecycleKey } from "@/lib/queries/lifecycle";
import type { TransitionInput } from "@/lib/schemas/lifecycle";

/** Request and approve stage transitions; both change stages, counts and pending lists, so the whole module refreshes. */
export function useLifecycleMutations(portfolioId: string) {
  const qc = useQueryClient();
  const notify = useNotify();
  const base = `/api/portfolios/${encodeURIComponent(portfolioId)}/lifecycle/transitions`;
  const refresh = () => qc.invalidateQueries({ queryKey: lifecycleKey(portfolioId) });
  const fail = (what: string) => (e: Error) => notify.error(`Could not ${what}`, e.message);

  const request = useMutation({
    mutationFn: (v: TransitionInput) => postJson<{ transition: { to_stage: string } }>(base, v),
    onSuccess: (r) => {
      notify.success("Transition requested", `To ${r.transition.to_stage}, waiting for approval`);
      return refresh();
    },
    onError: fail("request the transition"),
  });

  // Approving moves the app straight to the new stage, as the old page did (approve, then complete).
  const approve = useMutation({
    mutationFn: async (transitionId: string) => {
      const t = encodeURIComponent(transitionId);
      await postJson(`${base}/${t}/approve`, { reviewed_by: "Admin" });
      await postJson(`${base}/${t}/complete`);
    },
    onSuccess: () => {
      notify.success("Transition approved and completed");
      return refresh();
    },
    onError: fail("approve the transition"),
  });

  return { request, approve };
}
