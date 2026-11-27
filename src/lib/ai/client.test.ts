import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createProvider, withResilience } from "./client";
import { AIError } from "./errors";
import { PROVIDERS, defaultConfig } from "./providers";
import type { AIProvider } from "./types";

function fakeProvider(overrides: Partial<AIProvider>): AIProvider {
  return {
    id: "openai",
    model: "m",
    generateJSON: vi.fn(),
    streamText: async function* () {
      return;
    },
    testConnection: vi.fn(),
    ...overrides,
  };
}

describe("createProvider", () => {
  it("requires a key for hosted providers", () => {
    expect(() => createProvider(defaultConfig("anthropic"), null)).toThrow(AIError);
  });

  it("allows Ollama without a key", () => {
    expect(createProvider(defaultConfig("ollama"), null).id).toBe("ollama");
  });

  it("falls back to the default model when blank", () => {
    expect(createProvider({ ...defaultConfig("gemini"), model: "  " }, "k").model).toBe(
      PROVIDERS.gemini.defaultModel,
    );
  });
});

describe("withResilience", () => {
  it("retries JSON calls on transient errors", async () => {
    const generateJSON = vi
      .fn()
      .mockRejectedValueOnce(new AIError("server", "openai", "500"))
      .mockResolvedValue({ ok: true });
    const p = withResilience(fakeProvider({ generateJSON }), { baseDelayMs: 1 });
    await expect(
      p.generateJSON(z.object({ ok: z.boolean() }), [{ role: "user", content: "x" }]),
    ).resolves.toEqual({ ok: true });
    expect(generateJSON).toHaveBeenCalledTimes(2);
  });

  it("retries streams only before the first token", async () => {
    let attempts = 0;
    const p = withResilience(
      fakeProvider({
        streamText: async function* () {
          attempts++;
          if (attempts === 1) throw new AIError("rate_limit", "openai", "429");
          yield "a";
          yield "b";
        },
      }),
      { baseDelayMs: 1 },
    );
    let out = "";
    for await (const t of p.streamText([{ role: "user", content: "x" }])) out += t;
    expect(out).toBe("ab");
    expect(attempts).toBe(2);
  });
});
