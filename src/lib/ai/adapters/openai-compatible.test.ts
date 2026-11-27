import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AIError } from "../errors";
import { createOpenAIProvider } from "./openai";
import { createOpenRouterProvider } from "./openrouter";
import { collect, jsonResponse, mockFetch, streamResponse } from "./test-utils";

const Schema = z.object({ answer: z.string() });
const img = { base64: "QUJD", mediaType: "image/jpeg" as const };

describe("OpenAI adapter", () => {
  it("sends strict json_schema, images as data URLs, and no sampling params", async () => {
    const m = mockFetch(
      jsonResponse({
        choices: [{ message: { content: '{"answer":"42"}' }, finish_reason: "stop" }],
      }),
    );
    const p = createOpenAIProvider("sk-test", "gpt-test", m.fetch);
    await expect(
      p.generateJSON(Schema, [{ role: "user", content: "hi" }], [img], {
        system: "sys",
        schemaName: "x",
      }),
    ).resolves.toEqual({ answer: "42" });

    expect(m.url()).toBe("https://api.openai.com/v1/chat/completions");
    expect(m.headers().Authorization).toBe("Bearer sk-test");
    const body = m.body();
    expect(body.temperature).toBeUndefined();
    expect(body.response_format).toMatchObject({
      type: "json_schema",
      json_schema: { name: "x", strict: true },
    });
    const messages = body.messages as { role: string; content: unknown }[];
    expect(messages[0]).toEqual({ role: "system", content: "sys" });
    expect(JSON.stringify(messages[1])).toContain("data:image/jpeg;base64,QUJD");
  });

  it("maps 401 to a helpful auth error", async () => {
    const m = mockFetch(jsonResponse({ error: { message: "Incorrect API key" } }, { status: 401 }));
    const p = createOpenAIProvider("bad", "gpt-test", m.fetch);
    await expect(p.generateJSON(Schema, [{ role: "user", content: "hi" }])).rejects.toMatchObject({
      code: "auth",
      status: 401,
    });
  });

  it("maps 429 with Retry-After to a retryable rate-limit error", async () => {
    const m = mockFetch(
      new Response("slow down", { status: 429, headers: { "retry-after": "2" } }),
    );
    const p = createOpenAIProvider("k", "gpt-test", m.fetch);
    const err = await p
      .generateJSON(Schema, [{ role: "user", content: "hi" }])
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AIError);
    expect((err as AIError).code).toBe("rate_limit");
    expect((err as AIError).retryAfterMs).toBe(2000);
    expect((err as AIError).retryable).toBe(true);
  });

  it("reports refusals and truncation", async () => {
    const refusal = mockFetch(
      jsonResponse({
        choices: [{ message: { content: null, refusal: "no" }, finish_reason: "stop" }],
      }),
    );
    await expect(
      createOpenAIProvider("k", "m", refusal.fetch).generateJSON(Schema, [
        { role: "user", content: "x" },
      ]),
    ).rejects.toMatchObject({ code: "refusal" });
    const cut = mockFetch(
      jsonResponse({ choices: [{ message: { content: '{"ans' }, finish_reason: "length" }] }),
    );
    await expect(
      createOpenAIProvider("k", "m", cut.fetch).generateJSON(Schema, [
        { role: "user", content: "x" },
      ]),
    ).rejects.toMatchObject({ code: "truncated" });
  });

  it("streams SSE deltas until [DONE]", async () => {
    const m = mockFetch(
      streamResponse([
        'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"lo"}}]}\n\ndata: [DONE]\n\n',
      ]),
    );
    const p = createOpenAIProvider("k", "m", m.fetch);
    expect(await collect(p.streamText([{ role: "user", content: "hi" }]))).toBe("Hello");
    expect(m.body().stream).toBe(true);
  });

  it("surfaces network/CORS failures", async () => {
    const m = mockFetch(new TypeError("Failed to fetch"));
    await expect(createOpenAIProvider("k", "m", m.fetch).testConnection()).rejects.toMatchObject({
      code: "cors",
    });
  });
});

describe("OpenRouter adapter", () => {
  it("uses the OpenRouter endpoint with attribution headers", async () => {
    const m = mockFetch(jsonResponse({ choices: [{ message: { content: '{"answer":"ok"}' } }] }));
    const p = createOpenRouterProvider("sk-or", "anthropic/claude", m.fetch);
    await p.generateJSON(Schema, [{ role: "user", content: "hi" }]);
    expect(m.url()).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(m.headers()["X-Title"]).toBe("NutriVision");
    expect(m.body().model).toBe("anthropic/claude");
  });
});
