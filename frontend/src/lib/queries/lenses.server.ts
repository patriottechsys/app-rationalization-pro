import "server-only";

// Server-side JSON fetch for the costs, budget, vendors and benchmark prefetches (absolute URL, like src/lib/api.ts).
import { ApiError } from "@/lib/http";

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

export async function serverJson<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new ApiError(res.status, `${path} failed with ${res.status}`);
  return res.json() as Promise<T>;
}
