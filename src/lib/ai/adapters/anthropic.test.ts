import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const sdk = vi.hoisted(() => {
  class AnthropicError extends Error {}
  class APIError extends AnthropicError {
    status?: number;
    headers?: Headers;
    constructor(status?: number, message = "error", headers?: Headers) {
      super(message);
      this.status = status;
      this.headers = headers;
    }
  }
  class AuthenticationError extends APIError {}
  class PermissionDeniedError extends APIError {}
  class RateLimitError extends APIError {}
  class NotFoundError extends APIError {}
  class InternalServerError extends APIError {}
  class APIUserAbortError extends APIError {}
  class APIConnectionError extends APIError {}

  const parse = vi.fn();
  const stream = vi.fn();
  const retrieve = vi.fn();
  const ctorArgs: unknown[] = [];

  class Anthropic {
    static AnthropicError = AnthropicError;
    static APIError = APIError;
    static AuthenticationError = AuthenticationError;
    static PermissionDeniedError = PermissionDeniedError;
    static RateLimitError = RateLimitError;
    static NotFoundError = NotFoundError;
    static InternalServerError = InternalServerError;
    static APIUserAbortError = APIUserAbortError;
    static APIConnectionError = APIConnectionError;
    beta = { messages: { parse, stream } };
    models = { retrieve };
    constructor(opts: unknown) {
      ctorArgs.push(opts);
    }
  }
  return { Anthropic, parse, stream, retrieve, ctorArgs };
});

vi.mock("@anthropic-ai/sdk", () => ({ default: sdk.Anthropic }));
vi.mock("@anthropic-ai/sdk/helpers/beta/zod", () => ({
  betaZodOutputFormat: (schema: { parse: (v: unknown) => unknown }) => ({
    type: "json_schema",
    schema: "converted",
    __zod: schema,
    // Like the real helper: throws on invalid JSON or a schema mismatch.
    parse: (content: string) => schema.parse(JSON.parse(content)),
  }),
}));

const { createAnthropicProvider } = await import("./anthropic");

const Schema = z.object({ answer: z.string() });

function fakeStream(events: unknown[], final: { stop_reason: string }) {
  const abort = vi.fn();
  return {
    abort,
    finalMessage: vi.fn(async () => final),
    async *[Symbol.asyncIterator]() {
      for (const e of events) yield e;
    },
  };
}

describe("Anthropic adapter", () => {
  beforeEach(() => {
    sdk.parse.mockReset();
    sdk.stream.mockReset();
    sdk.retrieve.mockReset();
    sdk.ctorArgs.length = 0;
  });

  it("creates a browser client with the user's key and no SDK retries", () => {
    createAnthropicProvider("sk-ant", "claude-opus-5-5");
    expect(sdk.ctorArgs[0]).toMatchObject({
      apiKey: "sk-ant",
      dangerouslyAllowBrowser: true,
      maxRetries: 0,
    });
  });

  it("uses structured outputs, effort, fallbacks and no sampling/thinking params", async () => {
    sdk.parse.mockResolvedValue({
      stop_reason: "end_turn",
      parsed_output: { answer: "ok" },
      content: [],
    });
    const p = createAnthropicProvider("k", "claude-opus-5-5");
    const img = { base64: "QUJD", mediaType: "image/jpeg" as const };
    await expect(
      p.generateJSON(Schema, [{ role: "user", content: "hi" }], [img], { system: "sys" }),
    ).resolves.toEqual({ answer: "ok" });

    const params = sdk.parse.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(params.model).toBe("claude-opus-5-5");
    expect(params.betas).toEqual(["server-side-fallback-2026-07-01"]);
    expect(params.fallbacks).toBe("default");
    expect(params.output_config).toMatchObject({
      effort: "medium",
      format: { type: "json_schema" },
    });
    expect(params).not.toHaveProperty("temperature");
    expect(params).not.toHaveProperty("top_p");
    expect(params).not.toHaveProperty("top_k");
    expect(params).not.toHaveProperty("thinking");
    expect(params).not.toHaveProperty("tool_choice");
    const messages = params.messages as { role: string; content: { type: string }[] }[];
    expect(messages.at(-1)?.role).toBe("user");
    expect(messages.at(-1)?.content.map((b) => b.type)).toEqual(["image", "text"]);
  });

  it("checks stop_reason before reading content", async () => {
    sdk.parse.mockResolvedValue({ stop_reason: "refusal", parsed_output: null, content: [] });
    const p = createAnthropicProvider("k", "m");
    await expect(p.generateJSON(Schema, [{ role: "user", content: "x" }])).rejects.toMatchObject({
      code: "refusal",
    });
    sdk.parse.mockResolvedValue({ stop_reason: "max_tokens", parsed_output: null, content: [] });
    await expect(p.generateJSON(Schema, [{ role: "user", content: "x" }])).rejects.toMatchObject({
      code: "truncated",
    });
  });

  it("falls back to tolerant parsing when parsed_output is null", async () => {
    sdk.parse.mockResolvedValue({
      stop_reason: "end_turn",
      parsed_output: null,
      content: [{ type: "text", text: '{"answer":"repaired",}' }],
    });
    await expect(
      createAnthropicProvider("k", "m").generateJSON(Schema, [{ role: "user", content: "x" }]),
    ).resolves.toEqual({ answer: "repaired" });
  });

  it("refuses to send a conversation that ends on an assistant turn (no prefill)", async () => {
    const p = createAnthropicProvider("k", "m");
    await expect(
      p.generateJSON(Schema, [
        { role: "user", content: "a" },
        { role: "assistant", content: "{" },
      ]),
    ).rejects.toMatchObject({ code: "bad_request" });
    expect(sdk.parse).not.toHaveBeenCalled();
  });

  it("never lets the SDK's JSON parser throw before stop_reason is checked", async () => {
    sdk.parse.mockResolvedValue({ stop_reason: "refusal", parsed_output: null, content: [] });
    const p = createAnthropicProvider("k", "m");
    await expect(p.generateJSON(Schema, [{ role: "user", content: "x" }])).rejects.toMatchObject({
      code: "refusal",
    });
    const params = sdk.parse.mock.calls.at(-1)?.[0] as {
      output_config: { format: { parse: (c: string) => unknown } };
    };
    // An empty refusal or malformed text yields null instead of a generic SDK error.
    expect(params.output_config.format.parse("")).toBeNull();
    expect(params.output_config.format.parse("{not json")).toBeNull();
    expect(params.output_config.format.parse('{"answer":"ok"}')).toEqual({ answer: "ok" });
  });

  it("reports malformed model JSON as invalid_response, not a network error", async () => {
    sdk.parse.mockResolvedValue({
      stop_reason: "end_turn",
      parsed_output: null,
      content: [{ type: "text", text: "{not json at all" }],
    });
    const p = createAnthropicProvider("k", "m");
    const err = await p.generateJSON(Schema, [{ role: "user", content: "x" }]).catch((e) => e);
    expect(err).toMatchObject({ code: "invalid_response" });
    expect(err.retryable).toBe(false);
  });

  it("maps non-HTTP SDK errors (unreadable body) to invalid_response", async () => {
    sdk.parse.mockRejectedValueOnce(new sdk.Anthropic.AnthropicError("Failed to parse"));
    const p = createAnthropicProvider("k", "m");
    const err = await p.generateJSON(Schema, [{ role: "user", content: "x" }]).catch((e) => e);
    expect(err).toMatchObject({ code: "invalid_response" });
    expect(err.retryable).toBe(false);
  });

  it("maps SDK error classes to typed errors", async () => {
    sdk.parse.mockRejectedValueOnce(
      new sdk.Anthropic.AuthenticationError(401, "invalid x-api-key"),
    );
    const p = createAnthropicProvider("k", "m");
    await expect(p.generateJSON(Schema, [{ role: "user", content: "x" }])).rejects.toMatchObject({
      code: "auth",
    });
    sdk.parse.mockRejectedValueOnce(
      new sdk.Anthropic.RateLimitError(429, "slow", new Headers({ "retry-after": "3" })),
    );
    await expect(p.generateJSON(Schema, [{ role: "user", content: "x" }])).rejects.toMatchObject({
      code: "rate_limit",
      retryAfterMs: 3000,
    });
    sdk.parse.mockRejectedValueOnce(new sdk.Anthropic.APIUserAbortError(undefined, "aborted"));
    await expect(p.generateJSON(Schema, [{ role: "user", content: "x" }])).rejects.toMatchObject({
      code: "aborted",
    });
  });

  it("streams text deltas and surfaces refusals after the stream", async () => {
    const events = [
      { type: "content_block_start", content_block: { type: "text" } },
      { type: "content_block_delta", delta: { type: "text_delta", text: "Hi " } },
      { type: "content_block_delta", delta: { type: "thinking_delta", thinking: "hidden" } },
      { type: "content_block_delta", delta: { type: "text_delta", text: "there" } },
    ];
    const ok = fakeStream(events, { stop_reason: "end_turn" });
    sdk.stream.mockReturnValueOnce(ok);
    const p = createAnthropicProvider("k", "m");
    let out = "";
    for await (const t of p.streamText([{ role: "user", content: "x" }], { system: "s" })) out += t;
    expect(out).toBe("Hi there");
    expect(ok.abort).not.toHaveBeenCalled();
    const params = sdk.stream.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(params.output_config).toEqual({ effort: "medium" });
    expect(params.fallbacks).toBe("default");

    sdk.stream.mockReturnValueOnce(fakeStream([], { stop_reason: "refusal" }));
    const gen = p.streamText([{ role: "user", content: "x" }]);
    await expect(gen.next()).rejects.toMatchObject({ code: "refusal" });
  });

  it("tests the connection by retrieving the model", async () => {
    sdk.retrieve.mockResolvedValue({ id: "claude-opus-5-5" });
    await createAnthropicProvider("k", "claude-opus-5-5").testConnection();
    expect(sdk.retrieve).toHaveBeenCalledWith("claude-opus-5-5", {}, { signal: undefined });
  });
});
