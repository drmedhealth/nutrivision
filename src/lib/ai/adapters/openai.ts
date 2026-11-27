import { PROVIDERS } from "../providers";
import type { AIProvider } from "../types";
import { createOpenAICompatibleProvider } from "./openai-compatible";

/** OpenAI Chat Completions (`/v1/chat/completions`) with strict json_schema output. */
export function createOpenAIProvider(
  apiKey: string,
  model: string,
  fetchImpl?: typeof fetch,
): AIProvider {
  return createOpenAICompatibleProvider({
    id: "openai",
    apiKey,
    model,
    baseUrl: PROVIDERS.openai.defaultBaseUrl,
    fetchImpl,
  });
}
