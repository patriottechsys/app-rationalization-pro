// Advisor (chat) API: /api/chat/* in web/app.py. The Flask session cookie holds the chat session id,
// so these calls must run in the browser (same-origin /api rewrite), never during server render.
import { ApiError, postJson } from "@/lib/http";
import type { ChatMode } from "@/lib/schemas/advisor";

export type ChatStart = { session_id: string; mode: ChatMode; suggested_prompts: string[] };
export type ChatModeChange = { success: boolean; mode: ChatMode; suggested_prompts: string[] };
export type StreamEvent =
  | { type: "token"; content: string }
  | { type: "done"; suggested_prompts?: string[] }
  | { type: "error"; content: string };

export const startChat = (portfolioId: string, organization: string | null) =>
  postJson<ChatStart>("/api/chat/start", { portfolio_id: portfolioId, organization: organization ?? "Demo Organization" });

export const changeChatMode = (mode: ChatMode) => postJson<ChatModeChange>("/api/chat/mode", { mode });

/** Parses one SSE block (`data: {...}` lines); skips lines that are not valid JSON. */
export function parseSseBlock(block: string): StreamEvent[] {
  return block.split("\n").flatMap((line) => {
    if (!line.startsWith("data: ")) return [];
    try {
      return [JSON.parse(line.slice(6)) as StreamEvent];
    } catch {
      return [];
    }
  });
}

/** POSTs to /api/chat/stream and calls onEvent for every server-sent event as it arrives. */
export async function streamChat(message: string, signal: AbortSignal, onEvent: (e: StreamEvent) => void) {
  const res = await fetch("/api/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({ message }),
    signal,
  });
  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, (body as { error?: string }).error ?? `Request failed (${res.status})`);
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    blocks.forEach((b) => parseSseBlock(b).forEach(onEvent));
  }
  if (buffer) parseSseBlock(buffer).forEach(onEvent);
}
