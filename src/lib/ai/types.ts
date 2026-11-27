import type { z } from "zod";

export const PROVIDER_IDS = ["anthropic", "openai", "gemini", "openrouter", "ollama"] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export interface ProviderConfig {
  id: ProviderId;
  model: string;
  /** Only used by Ollama (and overridable for OpenRouter/OpenAI-compatible endpoints). */
  baseUrl: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ImageInput {
  /** Base64 data without the `data:` prefix. */
  base64: string;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
}

export interface RequestOptions {
  system?: string;
  signal?: AbortSignal;
  maxTokens?: number;
}

export interface JSONRequestOptions extends RequestOptions {
  /** Identifier for the schema (OpenAI requires a name). */
  schemaName?: string;
}

/**
 * Common interface implemented by every provider adapter. All calls go
 * directly from the browser to the provider; nothing is proxied.
 */
export interface AIProvider {
  readonly id: ProviderId;
  readonly model: string;
  /**
   * Request JSON conforming to `schema`. Images (if any) are attached to the
   * last user message. The result is always validated with zod.
   */
  generateJSON<T>(
    schema: z.ZodType<T>,
    messages: readonly ChatMessage[],
    images?: readonly ImageInput[],
    options?: JSONRequestOptions,
  ): Promise<T>;
  /** Stream plain text deltas. Throws `AIError` on failure or refusal. */
  streamText(
    messages: readonly ChatMessage[],
    options?: RequestOptions,
  ): AsyncGenerator<string, void, void>;
  /** Cheap request that validates the key/model/base URL. */
  testConnection(signal?: AbortSignal): Promise<void>;
}
