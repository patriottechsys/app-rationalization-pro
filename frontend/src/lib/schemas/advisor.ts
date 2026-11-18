// Input for the portfolio advisor (chat). UX validation only; the backend must validate too.
import { z } from "zod";

export const messageSchema = z.object({
  message: z.string().trim().min(1, "Type a question first").max(4000, "Keep it under 4,000 characters"),
});
export type MessageInput = z.infer<typeof messageSchema>;

// ConversationMode in src/ai_core/chat_engine.py.
export const CHAT_MODES = [
  { value: "general", label: "General" },
  { value: "portfolio_analysis", label: "Portfolio analysis" },
  { value: "time_discussion", label: "TIME discussion" },
  { value: "recommendation_review", label: "Recommendations" },
  { value: "roadmap_planning", label: "Roadmap planning" },
  { value: "cost_optimization", label: "Cost optimization" },
  { value: "compliance_review", label: "Compliance review" },
] as const;
export type ChatMode = (typeof CHAT_MODES)[number]["value"];
