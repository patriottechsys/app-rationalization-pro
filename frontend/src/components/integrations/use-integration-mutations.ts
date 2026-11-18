"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNotify } from "@/hooks/use-notify";
import { deleteJson, postJson } from "@/lib/http";
import { integrationKey, type Integration, type IntegrationAnalysis } from "@/lib/queries/integrations";
import { toIntegrationPayload, type IntegrationInput } from "@/lib/schemas/integrations";

const enc = encodeURIComponent;

/** Add, delete and analyze integrations. Analysis re-scores every integration, so all three refresh the list. */
export function useIntegrationMutations(portfolioId: string) {
  const qc = useQueryClient();
  const notify = useNotify();
  const refresh = () => qc.invalidateQueries({ queryKey: integrationKey(portfolioId) });
  const fail = (what: string) => (e: Error) => notify.error(`Could not ${what}`, e.message);

  const create = useMutation({
    mutationFn: (v: IntegrationInput) => postJson<Integration>(`/api/portfolios/${enc(portfolioId)}/integrations`, toIntegrationPayload(v)),
    onSuccess: (i) => {
      notify.success("Integration added", `Health ${Math.round(i.health_score ?? 0)} · ${i.health_status ?? "unscored"}`);
      return refresh();
    },
    onError: fail("add the integration"),
  });

  const remove = useMutation({
    mutationFn: (i: Integration) => deleteJson(`/api/integrations/${enc(i.id)}`).then(() => i),
    onSuccess: () => {
      notify.success("Integration removed");
      return refresh();
    },
    onError: fail("remove the integration"),
  });

  const analyze = useMutation({
    mutationFn: () => postJson<{ analysis: IntegrationAnalysis }>(`/api/portfolios/${enc(portfolioId)}/integrations/analyze`).then((r) => r.analysis),
    onSuccess: (a) => {
      notify.success("Integration health analyzed", `Overall ${a.overall_health} · average ${Math.round(a.average_health_score)}`);
      return refresh();
    },
    onError: fail("analyze integrations"),
  });

  return { create, remove, analyze };
}
