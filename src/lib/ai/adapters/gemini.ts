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
  RequestOptions,
} from "../types";

const PROVIDER = "gemini" as const;

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
interface Content {
  role: "user" | "model";
  parts: Part[];
}
interface GenerateResponse {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string };
}

export function toGeminiContents(
  messages: readonly ChatMessage[],
  images: readonly ImageInput[] = [],
): Content[] {
  return messages.map((m, i) => {
    const parts: Part[] = [];
    if (i === messages.length - 1 && m.role === "user") {
      for (const img of images)
        parts.push({ inline_data: { mime_type: img.mediaType, data: img.base64 } });
    }
    parts.push({ text: m.content });
    return { role: m.role === "assistant" ? "model" : "user", parts };
  });
}

function textOf(res: GenerateResponse): string {
  return (res.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
}

function checkBlocked(res: GenerateResponse): void {
  const finish = res.candidates?.[0]?.finishReason;
  if (
    res.promptFeedback?.blockReason ||
    finish === "SAFETY" ||
    finish === "PROHIBITED_CONTENT" ||
    finish === "RECITATION"
  ) {
    throw new AIError("refusal", PROVIDER, friendlyMessage("refusal", PROVIDER));
  }
  if (finish === "MAX_TOKENS")
    throw new AIError("truncated", PROVIDER, friendlyMessage("truncated", PROVIDER));
}

/** Google Gemini `generateContent` / `streamGenerateContent` REST API. */
export function createGeminiProvider(
  apiKey: string,
  model: string,
  baseUrl: string,
  fetchImpl?: typeof fetch,
): AIProvider {
  const base = normalizeBaseUrl(baseUrl);
  const doFetch = fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const modelPath = `${base}/models/${encodeURIComponent(model)}`;
  const headers = { "Content-Type": "application/json", "x-goog-api-key": apiKey };

  async function call(url: string, body: unknown, signal?: AbortSignal): Promise<Response> {
    let res: Response;
    try {
      res = await doFetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
    } catch (err) {
      throw errorFromFetchFailure(PROVIDER, err);
    }
    if (!res.ok) throw await errorFromResponse(PROVIDER, res);
    return res;
  }

  const systemInstruction = (system?: string) =>
    system ? { systemInstruction: { parts: [{ text: system }] } } : {};

  return {
    id: PROVIDER,
    model,

    async generateJSON<T>(
      schema: z.ZodType<T>,
      messages: readonly ChatMessage[],
      images: readonly ImageInput[] = [],
      options: JSONRequestOptions = {},
    ): Promise<T> {
      const res = await call(
        `${modelPath}:generateContent`,
        {
          ...systemInstruction(options.system),
          contents: toGeminiContents(messages, images),
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: toStrictJsonSchema(schema),
            maxOutputTokens: options.maxTokens ?? 16000,
          },
        },
        options.signal,
      );
      const data = (await res.json()) as GenerateResponse;
      checkBlocked(data);
      return parseModelJson(PROVIDER, textOf(data), schema);
    },

    async *streamText(messages: readonly ChatMessage[], options: RequestOptions = {}) {
      const res = await call(
        `${modelPath}:streamGenerateContent?alt=sse`,
        {
          ...systemInstruction(options.system),
          contents: toGeminiContents(messages),
          generationConfig: { maxOutputTokens: options.maxTokens ?? 16000 },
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
        for await (const payload of readSSE(res.body)) {
          const chunk = JSON.parse(payload) as GenerateResponse;
          if (chunk.error)
            throw new AIError(
              "server",
              PROVIDER,
              chunk.error.message ?? friendlyMessage("server", PROVIDER),
            );
          const finish = chunk.candidates?.[0]?.finishReason;
          if (finish && finish !== "STOP" && finish !== "MAX_TOKENS") checkBlocked(chunk);
          const text = textOf(chunk);
          if (text) yield text;
        }
      } catch (err) {
        throw errorFromFetchFailure(PROVIDER, err);
      }
    },

    async testConnection(signal?: AbortSignal) {
      let res: Response;
      try {
        res = await doFetch(modelPath, { headers: { "x-goog-api-key": apiKey }, signal });
      } catch (err) {
        throw errorFromFetchFailure(PROVIDER, err);
      }
      if (!res.ok) throw await errorFromResponse(PROVIDER, res);
    },
  };
}
