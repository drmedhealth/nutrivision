import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createGeminiProvider } from "./gemini";
import { createOllamaProvider } from "./ollama";
import { collect, jsonResponse, mockFetch, streamResponse } from "./test-utils";

const Schema = z.object({ answer: z.string() });
const img = { base64: "QUJD", mediaType: "image/jpeg" as const };
const BASE = "https://generativelanguage.googleapis.com/v1beta";

describe("Gemini adapter", () => {
  it("calls generateContent with inline image data and a JSON schema", async () => {
    const m = mockFetch(
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '{"answer":"yes"}' }] }, finishReason: "STOP" }],
      }),
    );
    const p = createGeminiProvider("AIza", "gemini-x", BASE, m.fetch);
    await expect(
      p.generateJSON(Schema, [{ role: "user", content: "hi" }], [img], { system: "sys" }),
    ).resolves.toEqual({ answer: "yes" });
    expect(m.url()).toBe(`${BASE}/models/gemini-x:generateContent`);
    expect(m.headers()["x-goog-api-key"]).toBe("AIza");
    const body = m.body() as {
      contents: { parts: unknown[] }[];
      generationConfig: Record<string, unknown>;
      systemInstruction: unknown;
    };
    expect(body.contents[0]?.parts[0]).toEqual({
      inline_data: { mime_type: "image/jpeg", data: "QUJD" },
    });
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.responseJsonSchema).toBeDefined();
    expect(body.systemInstruction).toEqual({ parts: [{ text: "sys" }] });
  });

  it("treats a 400 API_KEY_INVALID as an auth error", async () => {
    const m = mockFetch(
      jsonResponse(
        { error: { message: "API key not valid. Please pass a valid API key." } },
        { status: 400 },
      ),
    );
    await expect(
      createGeminiProvider("bad", "g", BASE, m.fetch).testConnection(),
    ).rejects.toMatchObject({ code: "auth" });
  });

  it("maps safety blocks to refusals", async () => {
    const m = mockFetch(jsonResponse({ promptFeedback: { blockReason: "SAFETY" } }));
    await expect(
      createGeminiProvider("k", "g", BASE, m.fetch).generateJSON(Schema, [
        { role: "user", content: "x" },
      ]),
    ).rejects.toMatchObject({ code: "refusal" });
  });

  it("streams SSE and maps assistant role to model", async () => {
    const m = mockFetch(
      streamResponse([
        'data: {"candidates":[{"content":{"parts":[{"text":"A"}]}}]}\n\n',
        'data: {"candidates":[{"content":{"parts":[{"text":"B"}]},"finishReason":"STOP"}]}\n\n',
      ]),
    );
    const p = createGeminiProvider("k", "g", BASE, m.fetch);
    const text = await collect(
      p.streamText([
        { role: "user", content: "1" },
        { role: "assistant", content: "2" },
        { role: "user", content: "3" },
      ]),
    );
    expect(text).toBe("AB");
    expect(m.url()).toContain(":streamGenerateContent?alt=sse");
    expect((m.body().contents as { role: string }[]).map((c) => c.role)).toEqual([
      "user",
      "model",
      "user",
    ]);
  });
});

describe("Ollama adapter", () => {
  it("posts to /api/chat with images and a format schema", async () => {
    const m = mockFetch(jsonResponse({ message: { content: '{"answer":"local"}' }, done: true }));
    const p = createOllamaProvider("llava", "http://localhost:11434/", m.fetch);
    await expect(p.generateJSON(Schema, [{ role: "user", content: "hi" }], [img])).resolves.toEqual(
      { answer: "local" },
    );
    expect(m.url()).toBe("http://localhost:11434/api/chat");
    const body = m.body() as {
      messages: { images?: string[] }[];
      format: unknown;
      stream: boolean;
    };
    expect(body.messages.at(-1)?.images).toEqual(["QUJD"]);
    expect(body.format).toMatchObject({ type: "object" });
    expect(body.stream).toBe(false);
  });

  it("gives an OLLAMA_ORIGINS hint when the request is blocked", async () => {
    const m = mockFetch(new TypeError("Failed to fetch"));
    const err = await createOllamaProvider("llava", "http://localhost:11434", m.fetch)
      .testConnection()
      .then(
        () => null,
        (e: unknown) => e as Error,
      );
    expect(err?.message).toMatch(/OLLAMA_ORIGINS/);
  });

  it("reports a missing model on test connection", async () => {
    const m = mockFetch(jsonResponse({ models: [{ name: "llama3:latest" }] }));
    await expect(
      createOllamaProvider("llava", "http://localhost:11434", m.fetch).testConnection(),
    ).rejects.toMatchObject({ code: "not_found" });
  });

  it("streams NDJSON", async () => {
    const m = mockFetch(
      streamResponse([
        '{"message":{"content":"Hi"},"done":false}\n{"message":{"content":" there"},',
        '"done":false}\n{"done":true}\n',
      ]),
    );
    expect(
      await collect(
        createOllamaProvider("m", "http://x", m.fetch).streamText([
          { role: "user", content: "yo" },
        ]),
      ),
    ).toBe("Hi there");
  });
});
