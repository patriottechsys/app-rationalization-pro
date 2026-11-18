import "server-only";

// Typed client for the backend JSON API (today: Flask, see web/app.py).
// Server components call the backend directly; the browser goes through the /api rewrite.

import type { Application, Portfolio } from "@/lib/api-types";
import { ApiError } from "@/lib/http";

export type * from "@/lib/api-types";

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

export { ApiError };

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new ApiError(res.status, `GET ${path} failed with ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  portfolios: () => get<Portfolio[]>("/api/portfolios"),
  portfolio: (id: string) => get<Portfolio>(`/api/portfolios/${encodeURIComponent(id)}`),
  applications: (id: string) => get<Application[]>(`/api/portfolios/${encodeURIComponent(id)}/applications`),
};
