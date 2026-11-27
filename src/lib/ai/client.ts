import { createAnthropicProvider } from "./adapters/anthropic";
import { createGeminiProvider } from "./adapters/gemini";
import { createOllamaProvider } from "./adapters/ollama";
import { createOpenAIProvider } from "./adapters/openai";
import { createOpenRouterProvider } from "./adapters/openrouter";
import { AIError, friendlyMessage } from "./errors";
import { PROVIDERS } from "./providers";
import { withRetry, type RetryOptions } from "./retry";
import type { AIProvider, ProviderConfig } from "./types";

/** Instantiate the adapter for a provider config. */
export function createProvider(config: ProviderConfig, apiKey: string | null): AIProvider {
  const meta = PROVIDERS[config.id];
  const model = config.model.trim() || meta.defaultModel;
  if (meta.requiresKey && !apiKey)
    throw new AIError("no_key", config.id, friendlyMessage("no_key", config.id));
  const key = apiKey ?? "";
  switch (config.id) {
    case "anthropic":
      return createAnthropicProvider(key, model);
    case "openai":
      return createOpenAIProvider(key, model);
    case "gemini":
      return createGeminiProvider(key, model, meta.defaultBaseUrl);
    case "openrouter":
      return createOpenRouterProvider(key, model);
    case "ollama":
      return createOllamaProvider(model, config.baseUrl || meta.defaultBaseUrl);
  }
}

/**
 * Decorate a provider with retry + backoff. JSON calls are retried whole;
 * streams are retried only if they fail before the first token arrives, so a
 * user never sees duplicated text.
 */
export function withResilience(
  provider: AIProvider,
  retry: Omit<RetryOptions, "signal"> = {},
): AIProvider {
  return {
    id: provider.id,
    model: provider.model,
    generateJSON(schema, messages, images, options) {
      return withRetry(() => provider.generateJSON(schema, messages, images, options), {
        ...retry,
        signal: options?.signal,
      });
    },
    async *streamText(messages, options) {
      let started = false;
      const iterator = await withRetry(
        async () => {
          const it = provider.streamText(messages, options);
          const first = await it.next();
          return { it, first };
        },
        { ...retry, signal: options?.signal },
      );
      if (!iterator.first.done) {
        started = true;
        yield iterator.first.value;
      }
      if (started) yield* iterator.it;
    },
    testConnection(signal) {
      return provider.testConnection(signal);
    },
  };
}
