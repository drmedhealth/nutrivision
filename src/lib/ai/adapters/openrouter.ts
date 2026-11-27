import { PROVIDERS } from "../providers";
import type { AIProvider } from "../types";
import { createOpenAICompatibleProvider } from "./openai-compatible";

/** OpenRouter's OpenAI-compatible API. Attribution headers are optional but recommended. */
export function createOpenRouterProvider(
  apiKey: string,
  model: string,
  fetchImpl?: typeof fetch,
): AIProvider {
  return createOpenAICompatibleProvider({
    id: "openrouter",
    apiKey,
    model,
    baseUrl: PROVIDERS.openrouter.defaultBaseUrl,
    extraHeaders: {
      ...(typeof window !== "undefined" ? { "HTTP-Referer": window.location.origin } : {}),
      "X-Title": "NutriVision",
    },
    fetchImpl,
  });
}
