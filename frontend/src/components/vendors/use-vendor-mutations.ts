"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNotify } from "@/hooks/use-notify";
import { deleteJson, postJson } from "@/lib/http";
import { vendorKeys, vendorsPath, type Vendor, type VendorAssessment } from "@/lib/queries/vendors";
import { toVendorPayload, type VendorInput } from "@/lib/schemas/vendors";

const enc = encodeURIComponent;

/** Add, delete and risk-assess vendors; list and summary refresh after each change. */
export function useVendorMutations(portfolioId: string) {
  const qc = useQueryClient();
  const notify = useNotify();
  const refresh = () => qc.invalidateQueries({ queryKey: vendorKeys.all(portfolioId) });
  const fail = (what: string) => (e: Error) => notify.error(`Could not ${what}`, e.message);

  const create = useMutation({
    mutationFn: (v: VendorInput) => postJson<Vendor>(vendorsPath(portfolioId), toVendorPayload(v)),
    onSuccess: (v) => {
      notify.success(`${v.name} added`);
      return refresh();
    },
    onError: fail("add the vendor"),
  });

  const remove = useMutation({
    mutationFn: (v: Vendor) => deleteJson(`/api/vendors/${enc(v.id)}`).then(() => v),
    onSuccess: (v) => {
      notify.success(`${v.name} deleted`);
      return refresh();
    },
    onError: fail("delete the vendor"),
  });

  // Same inputs the old page sent; the engine weighs spend against total IT spend.
  const assess = useMutation({
    mutationFn: (v: Vendor) =>
      postJson<{ assessment: VendorAssessment }>(`/api/vendors/${enc(v.id)}/assess`, { industry: "general", total_it_spend: 1_000_000 }).then((r) => r.assessment),
    onError: fail("assess the vendor"),
  });

  return { create, remove, assess };
}
