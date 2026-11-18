"use client";

import { useToast } from "@astryxdesign/core/Toast";

/** Success and error toasts for mutations: `notify.success("Saved")`, `notify.error("Could not save", e.message)`. */
export function useNotify() {
  const showToast = useToast();
  const body = (title: string, detail?: string) => (detail ? `${title}. ${detail}` : title);
  return {
    success: (title: string, detail?: string) => showToast({ body: body(title, detail), type: "info", uniqueID: title }),
    error: (title: string, detail?: string) => showToast({ body: body(title, detail), type: "error", uniqueID: title }),
  };
}
