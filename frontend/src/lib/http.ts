// Browser-side JSON helpers. Requests go to same-origin /api, which next.config.ts rewrites to the backend.

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { Accept: "application/json", ...init?.headers } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string }).error ?? `Request failed (${res.status})`);
  return body as T;
}

export const getJson = <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal });

export const postJson = <T>(path: string, data?: unknown) =>
  request<T>(path, {
    method: "POST",
    headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });

export const putJson = <T>(path: string, data: unknown) =>
  request<T>(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

export const deleteJson = <T = { success: boolean }>(path: string) => request<T>(path, { method: "DELETE" });
