import type { z } from "zod";
import { AIError, errorFromFetchFailure, errorFromResponse, friendlyMessage } from "../errors";
import { toStrictJsonSchema } from "../json-schema";
import { parseModelJson } from "../json";
import { normalizeBaseUrl } from "../providers";
import { readSSE } from "../stream";
import type {
  AIProvider,
  ChatMessage,
  ImageInput,
  JSONRequestOptions,
  ProviderId,
  RequestOptions,
} from "../types";

type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail?: "auto" | "low" | "high" } };

interface OAIMessage {
  role: "system" | "user" | "assistant";
  content: string | ContentPart[];
}

interface ChatCompletion {
  choices?: {
    message?: { content?: string | null; refusal?: string | null };
    finish_reason?: string | null;
  }[];
}

interface ChatChunk {
  choices?: {
    delta?: { content?: string | null; refusal?: string | null };
    finish_reason?: string | null;
  }[];
  error?: { message?: string };
}

export function toOpenAIMessages(
  messages: readonly ChatMessage[],
  images: readonly ImageInput[] = [],
  system?: string,
): OAIMessage[] {
  const out: OAIMessage[] = [];
  if (system) out.push({ role: "system", content: system });
  messages.forEach((m, i) => {
    const isLast = i === messages.length - 1;
    if (isLast && m.role === "user" && images.length) {
      out.push({
        role: "user",
        content: [
          ...images.map<ContentPart>((img) => ({
            type: "image_url",
            image_url: { url: `data:${img.mediaType};base64,${img.base64}`, detail: "high" },
          })),
          { type: "text", text: m.content },
        ],
      });
    } else {
      out.push({ role: m.role, content: m.content });
    }
  });
  return out;
}

export interface OpenAICompatibleOptions {
  id: Extract<ProviderId, "openai" | "openrouter">;
  apiKey: string;
  model: string;
  baseUrl: string;
  extraHeaders?: Record<string, string>;
  fetchImpl?: typeof fetch;
}

/**
 * Adapter for OpenAI Chat Completions and OpenAI-compatible APIs (OpenRouter).
 * JSON uses `response_format: { type: "json_schema", strict: true }`.
 * Sampling parameters are left at provider defaults (reasoning models reject them).
 */
export function createOpenAICompatibleProvider(opts: OpenAICompatibleOptions): AIProvider {
  const { id, apiKey, model, extraHeaders = {} } = opts;
  const base = normalizeBaseUrl(opts.baseUrl);
  const doFetch = opts.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function post(body: Record<string, unknown>, signal?: AbortSignal): Promise<Response> {
    let res: Response;
    try {
      res = await doFetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          ...extraHeaders,
        },
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      throw errorFromFetchFailure(id, err);
    }
    if (!res.ok) throw await errorFromResponse(id, res);
    return res;
  }

  return {
    id,
    model,

    async generateJSON<T>(
      schema: z.ZodType<T>,
      messages: readonly ChatMessage[],
      images: readonly ImageInput[] = [],
      options: JSONRequestOptions = {},
    ): Promise<T> {
      const res = await post(
        {
          model,
          messages: toOpenAIMessages(messages, images, options.system),
          max_completion_tokens: options.maxTokens ?? 16000,
          response_format: {
            type: "json_schema",
            json_schema: {
              name: options.schemaName ?? "result",
              strict: true,
              schema: toStrictJsonSchema(schema),
            },
          },
        },
        options.signal,
      );
      const data = (await res.json()) as ChatCompletion;
      const choice = data.choices?.[0];
      if (choice?.message?.refusal)
        throw new AIError("refusal", id, friendlyMessage("refusal", id));
      if (choice?.finish_reason === "length")
        throw new AIError("truncated", id, friendlyMessage("truncated", id));
      if (choice?.finish_reason === "content_filter")
        throw new AIError("refusal", id, friendlyMessage("refusal", id));
      const text = choice?.message?.content;
      if (!text)
        throw new AIError(
          "invalid_response",
          id,
          friendlyMessage("invalid_response", id, "empty response"),
        );
      return parseModelJson(id, text, schema);
    },

    async *streamText(messages: readonly ChatMessage[], options: RequestOptions = {}) {
      const res = await post(
        {
          model,
          messages: toOpenAIMessages(messages, [], options.system),
          max_completion_tokens: options.maxTokens ?? 16000,
          stream: true,
        },
        options.signal,
      );
      if (!res.body)
        throw new AIError(
          "invalid_response",
          id,
          friendlyMessage("invalid_response", id, "no stream"),
        );
      try {
        for await (const payload of readSSE(res.body)) {
          if (payload === "[DONE]") return;
          const chunk = JSON.parse(payload) as ChatChunk;
          if (chunk.error)
            throw new AIError("server", id, chunk.error.message ?? friendlyMessage("server", id));
          const choice = chunk.choices?.[0];
          if (choice?.delta?.refusal)
            throw new AIError("refusal", id, friendlyMessage("refusal", id));
          if (choice?.finish_reason === "content_filter")
            throw new AIError("refusal", id, friendlyMessage("refusal", id));
          const delta = choice?.delta?.content;
          if (delta) yield delta;
        }
      } catch (err) {
        throw errorFromFetchFailure(id, err);
      }
    },

    async testConnection(signal?: AbortSignal) {
      if (id === "openai") {
        let res: Response;
        try {
          res = await doFetch(`${base}/models/${encodeURIComponent(model)}`, {
            headers: { Authorization: `Bearer ${apiKey}` },
            signal,
          });
        } catch (err) {
          throw errorFromFetchFailure(id, err);
        }
        if (!res.ok) throw await errorFromResponse(id, res);
        return;
      }
      // OpenRouter: a 1-token completion validates key + model routing.
      await post(
        { model, messages: [{ role: "user", content: "ping" }], max_completion_tokens: 1 },
        signal,
      );
    },
  };
}
