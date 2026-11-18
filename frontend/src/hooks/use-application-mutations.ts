"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteJson, postJson, putJson } from "@/lib/http";
import { keys } from "@/lib/queries";
import { useNotify } from "@/hooks/use-notify";
import { toApplicationPayload, type ApplicationInput } from "@/lib/schemas";
import type { Application } from "@/lib/api-types";

const enc = encodeURIComponent;

/** Create, update and delete applications; every change re-scores and refreshes the portfolio. */
export function useApplicationMutations(portfolioId: string) {
  const qc = useQueryClient();
  const notify = useNotify();
  // Detail, applications and the portfolio list all show totals that change with an app.
  const refresh = () =>
    Promise.all([qc.invalidateQueries({ queryKey: keys.portfolio(portfolioId) }), qc.invalidateQueries({ queryKey: keys.portfolios })]);
  const fail = (what: string) => (e: Error) => notify.error(`Could not ${what}`, e.message);

  const create = useMutation({
    mutationFn: (v: ApplicationInput) => postJson<Application>(`/api/portfolios/${enc(portfolioId)}/applications`, toApplicationPayload(v)),
    onSuccess: (app) => {
      notify.success(`${app.name} added`, app.time_category ? `Scored as ${app.time_category}` : undefined);
      return refresh();
    },
    onError: fail("add the application"),
  });

  const update = useMutation({
    mutationFn: ({ id, value }: { id: string; value: ApplicationInput }) => putJson<Application>(`/api/applications/${enc(id)}`, toApplicationPayload(value)),
    onSuccess: (app) => {
      notify.success(`${app.name} updated`, app.time_category ? `Now ${app.time_category}` : undefined);
      return refresh();
    },
    onError: fail("save the changes"),
  });

  const remove = useMutation({
    mutationFn: (app: Application) => deleteJson(`/api/applications/${enc(app.id)}`).then(() => app),
    onSuccess: (app) => {
      notify.success(`${app.name} deleted`);
      return refresh();
    },
    onError: fail("delete the application"),
  });

  return { create, update, remove };
}
