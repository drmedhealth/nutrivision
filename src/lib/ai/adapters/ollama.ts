import type { z } from "zod";
import { AIError, errorFromFetchFailure, errorFromResponse, friendlyMessage } from "../errors";
import { toStrictJsonSchema } from "../json-schema";
import { parseModelJson } from "../json";
import { normalizeBaseUrl } from "../providers";
import { readNDJSON } from "../stream";
import type {
  AIProvider,
  ChatMessage,
  ImageInput,
  JSONRequestOptions,
  RequestOptions,
} from "../types";

const PROVIDER = "ollama" as const;

interface OllamaMessage {
  role: "system" | "user" | "assistant";
  content: string;
  images?: string[];
}
interface OllamaChatResponse {
  message?: { content?: string };
  done?: boolean;
  done_reason?: string;
  error?: string;
}

export function toOllamaMessages(
  messages: readonly ChatMessage[],
  images: readonly ImageInput[] = [],
  system?: string,
): OllamaMessage[] {
  const out: OllamaMessage[] = system ? [{ role: "system", content: system }] : [];
  messages.forEach((m, i) => {
    const attach = i === messages.length - 1 && m.role === "user" && images.length > 0;
    out.push(
      attach
        ? { role: m.role, content: m.content, images: images.map((x) => x.base64) }
        : { role: m.role, content: m.content },
    );
  });
  return out;
}

/**
 * Ollama `/api/chat` (local). The browser calls the local server directly, so
 * Ollama must allow this origin via the OLLAMA_ORIGINS environment variable.
 */
export function createOllamaProvider(
  model: string,
  baseUrl: string,
  fetchImpl?: typeof fetch,
): AIProvider {
  const base = normalizeBaseUrl(baseUrl);
  const doFetch = fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function chat(body: Record<string, unknown>, signal?: AbortSignal): Promise<Response> {
    let res: Response;
    try {
      res = await doFetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, ...body }),
        signal,
      });
    } catch (err) {
      throw errorFromFetchFailure(PROVIDER, err);
    }
    if (!res.ok) throw await errorFromResponse(PROVIDER, res);
    return res;
  }

  return {
    id: PROVIDER,
    model,

    async generateJSON<T>(
      schema: z.ZodType<T>,
      messages: readonly ChatMessage[],
      images: readonly ImageInput[] = [],
      options: JSONRequestOptions = {},
    ): Promise<T> {
      const res = await chat(
        {
          messages: toOllamaMessages(messages, images, options.system),
          format: toStrictJsonSchema(schema),
          stream: false,
          options: { num_predict: options.maxTokens ?? 8192 },
        },
        options.signal,
      );
      const data = (await res.json()) as OllamaChatResponse;
      if (data.error)
        throw new AIError(
          "bad_request",
          PROVIDER,
          friendlyMessage("bad_request", PROVIDER, data.error),
        );
      if (data.done_reason === "length")
        throw new AIError("truncated", PROVIDER, friendlyMessage("truncated", PROVIDER));
      return parseModelJson(PROVIDER, data.message?.content ?? "", schema);
    },

    async *streamText(messages: readonly ChatMessage[], options: RequestOptions = {}) {
      const res = await chat(
        {
          messages: toOllamaMessages(messages, [], options.system),
          stream: true,
          options: { num_predict: options.maxTokens ?? 8192 },
        },
        options.signal,
      );
      if (!res.body)
        throw new AIError(
          "invalid_response",
          PROVIDER,
          friendlyMessage("invalid_response", PROVIDER, "no stream"),
        );
      try {
        for await (const raw of readNDJSON(res.body)) {
          const chunk = raw as OllamaChatResponse;
          if (chunk.error)
            throw new AIError(
              "bad_request",
              PROVIDER,
              friendlyMessage("bad_request", PROVIDER, chunk.error),
            );
          const text = chunk.message?.content;
          if (text) yield text;
          if (chunk.done) return;
        }
      } catch (err) {
        throw errorFromFetchFailure(PROVIDER, err);
      }
    },

    async testConnection(signal?: AbortSignal) {
      let res: Response;
      try {
        res = await doFetch(`${base}/api/tags`, { signal });
      } catch (err) {
        throw errorFromFetchFailure(PROVIDER, err);
      }
      if (!res.ok) throw await errorFromResponse(PROVIDER, res);
      const data = (await res.json()) as { models?: { name?: string; model?: string }[] };
      const names = (data.models ?? []).flatMap((m) => [m.name ?? "", m.model ?? ""]);
      const wanted = model.includes(":") ? model : `${model}:latest`;
      if (!names.some((n) => n === model || n === wanted)) {
        throw new AIError(
          "not_found",
          PROVIDER,
          `Ollama is reachable, but the model "${model}" isn't installed. Run: ollama pull ${model}`,
        );
      }
    },
  };
}
