import type { ChatMessage } from "@/lib/ai/types";
import type { ChatTurn } from "@/lib/schemas";

/**
 * The trailing window of turns sent to the provider. Providers (Anthropic,
 * Gemini) require the conversation to start with a user turn, so any leading
 * assistant turns left by the window cut are dropped.
 */
export function toProviderHistory(turns: readonly ChatTurn[], max = 12): ChatMessage[] {
  const window = turns.slice(-max);
  const firstUser = window.findIndex((t) => t.role === "user");
  if (firstUser === -1) return [];
  return window.slice(firstUser).map(({ role, content }) => ({ role, content }));
}
