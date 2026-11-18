"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNotify } from "@/hooks/use-notify";
import { deleteJson, postJson } from "@/lib/http";
import { dependencyKey, type Dependency, type DependencyAnalysis } from "@/lib/queries/dependencies";
import { toDependencyPayload, type DependencyInput } from "@/lib/schemas/dependencies";

const enc = encodeURIComponent;

/** Add, delete and analyze dependencies. Writes refresh the dependency list; the analysis result lives in `analyze.data`. */
export function useDependencyMutations(portfolioId: string) {
  const qc = useQueryClient();
  const notify = useNotify();
  const refresh = () => qc.invalidateQueries({ queryKey: dependencyKey(portfolioId) });
  const fail = (what: string) => (e: Error) => notify.error(`Could not ${what}`, e.message);

  const create = useMutation({
    mutationFn: (v: DependencyInput) => postJson<Dependency>(`/api/portfolios/${enc(portfolioId)}/dependencies`, toDependencyPayload(v)),
    onSuccess: (d) => {
      notify.success("Dependency added", `${d.source_app_name} depends on ${d.target_app_name}`);
      return refresh();
    },
    onError: fail("add the dependency"),
  });

  const remove = useMutation({
    mutationFn: (d: Dependency) => deleteJson(`/api/dependencies/${enc(d.id)}`).then(() => d),
    onSuccess: () => {
      notify.success("Dependency removed");
      return refresh();
    },
    onError: fail("remove the dependency"),
  });

  const analyze = useMutation({
    mutationFn: () => postJson<{ analysis: DependencyAnalysis }>(`/api/portfolios/${enc(portfolioId)}/dependencies/analyze`).then((r) => r.analysis),
    onSuccess: (a) => {
      notify.success("Dependency analysis done", `Risk ${a.overall_risk_level} · ${a.circular_dependency_count} circular`);
      return refresh();
    },
    onError: fail("analyze dependencies"),
  });

  return { create, remove, analyze };
}
