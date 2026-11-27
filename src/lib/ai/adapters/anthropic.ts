import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { AIError, errorFromFetchFailure, friendlyMessage, redactSecrets } from "../errors";
import { parseModelJson, validate } from "../json";
import type {
  AIProvider,
  ChatMessage,
  ImageInput,
  JSONRequestOptions,
  RequestOptions,
} from "../types";

/**
 * Anthropic adapter (official SDK, called directly from the browser).
 *
 * Request shape follows the Claude API guidance for claude-opus-5-5:
 *  - thinking is omitted (adaptive is the model default; "disabled"/budgets 400)
 *  - no temperature / top_p / top_k (rejected)
 *  - no assistant prefill: the conversation always ends on a user turn
 *  - JSON via structured outputs (`output_config.format`), not forced tool_choice
 *  - explicit `output_config.effort`
 *  - server-side refusal fallbacks (`fallbacks: "default"`, beta header)
 *  - `stop_reason` is checked (refusal / max_tokens) before reading content
 */

const FALLBACK_BETA = "server-side-fallback-2026-07-01";
const EFFORT = "medium" as const;
const PROVIDER = "anthropic" as const;

type BetaMessageParam = Anthropic.Beta.BetaMessageParam;
type BetaContentBlockParam = Anthropic.Beta.BetaContentBlockParam;

export function toAnthropicMessages(
  messages: readonly ChatMessage[],
  images: readonly ImageInput[] = [],
): BetaMessageParam[] {
  const out: BetaMessageParam[] = messages.map((m) => ({ role: m.role, content: m.content }));
  const last = out[out.length - 1];
  if (!last || last.role !== "user") {
    throw new AIError("bad_request", PROVIDER, "The conversation must end with a user message.");
  }
  if (images.length) {
    const blocks: BetaContentBlockParam[] = images.map((img) => ({
      type: "image",
      source: { type: "base64", media_type: img.mediaType, data: img.base64 },
    }));
    blocks.push({ type: "text", text: typeof last.content === "string" ? last.content : "" });
    out[out.length - 1] = { role: "user", content: blocks };
  }
  return out;
}

export function mapAnthropicError(err: unknown): AIError {
  if (err instanceof AIError) return err;
  if (err instanceof Anthropic.APIUserAbortError) {
    return new AIError("aborted", PROVIDER, friendlyMessage("aborted", PROVIDER), { cause: err });
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return new AIError("cors", PROVIDER, friendlyMessage("cors", PROVIDER), { cause: err });
  }
  if (err instanceof Anthropic.APIError) {
    const status = err.status;
    const retryAfter = err.headers?.get("retry-after");
    const retryAfterMs =
      retryAfter && Number.isFinite(Number(retryAfter)) ? Number(retryAfter) * 1000 : undefined;
    const code =
      err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError
        ? "auth"
        : err instanceof Anthropic.RateLimitError
          ? "rate_limit"
          : err instanceof Anthropic.NotFoundError
            ? "not_found"
            : err instanceof Anthropic.InternalServerError ||
                (status !== undefined && status >= 500)
              ? "server"
              : "bad_request";
    return new AIError(
      code,
      PROVIDER,
      friendlyMessage(code, PROVIDER, redactSecrets(err.message)),
      {
        status,
        retryAfterMs,
        cause: err,
      },
    );
  }
  // Non-HTTP SDK errors (e.g. an unparseable response body) are not network failures:
  // report them as a response NutriVision couldn't read, which is not retried.
  if (err instanceof Anthropic.AnthropicError) {
    return new AIError(
      "invalid_response",
      PROVIDER,
      friendlyMessage("invalid_response", PROVIDER),
      { cause: err },
    );
  }
  return errorFromFetchFailure(PROVIDER, err);
}

/**
 * The SDK's structured-output parser throws a generic AnthropicError when the text is not
 * valid JSON, which happens before `stop_reason` can be checked (an empty refusal fails the
 * same way). Return null instead so refusals and truncation are detected first and bad JSON
 * goes through our own tolerant parser, which reports a typed `invalid_response`.
 */
function lenientOutputFormat<T>(schema: z.ZodType<T>) {
  const format = betaZodOutputFormat(schema);
  return {
    ...format,
    parse: (content: string): T | null => {
      try {
        return format.parse(content);
      } catch {
        return null;
      }
    },
  };
}

function assertStop(stopReason: string | null): void {
  if (stopReason === "refusal")
    throw new AIError("refusal", PROVIDER, friendlyMessage("refusal", PROVIDER));
  if (stopReason === "max_tokens")
    throw new AIError("truncated", PROVIDER, friendlyMessage("truncated", PROVIDER));
}

export function createAnthropicProvider(apiKey: string, model: string): AIProvider {
  const client = new Anthropic({
    apiKey,
    // Keys are the user's own and stay on their device; requests go straight to Anthropic.
    dangerouslyAllowBrowser: true,
    // Retries are handled uniformly (with backoff + cancellation) by the AI client layer.
    maxRetries: 0,
  });

  return {
    id: PROVIDER,
    model,

    async generateJSON<T>(
      schema: z.ZodType<T>,
      messages: readonly ChatMessage[],
      images: readonly ImageInput[] = [],
      options: JSONRequestOptions = {},
    ): Promise<T> {
      try {
        const response = await client.beta.messages.parse(
          {
            model,
            max_tokens: options.maxTokens ?? 16000,
            betas: [FALLBACK_BETA],
            fallbacks: "default",
            ...(options.system ? { system: options.system } : {}),
            messages: toAnthropicMessages(messages, images),
            output_config: { effort: EFFORT, format: lenientOutputFormat(schema) },
          },
          { signal: options.signal },
        );
        assertStop(response.stop_reason);
        if (response.parsed_output !== null)
          return validate(PROVIDER, response.parsed_output, schema);
        // Fall back to our own tolerant parser if the SDK could not parse.
        const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
        return parseModelJson(PROVIDER, text, schema);
      } catch (err) {
        throw mapAnthropicError(err);
      }
    },

    async *streamText(messages: readonly ChatMessage[], options: RequestOptions = {}) {
      const stream = client.beta.messages.stream(
        {
          model,
          max_tokens: options.maxTokens ?? 32000,
          betas: [FALLBACK_BETA],
          fallbacks: "default",
          ...(options.system ? { system: options.system } : {}),
          messages: toAnthropicMessages(messages),
          output_config: { effort: EFFORT },
        },
        { signal: options.signal },
      );
      let finished = false;
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            yield event.delta.text;
          }
        }
        const final = await stream.finalMessage();
        finished = true;
        if (final.stop_reason === "refusal") {
          throw new AIError("refusal", PROVIDER, friendlyMessage("refusal", PROVIDER));
        }
        // max_tokens on a plain text answer: keep what streamed; the UI shows it as-is.
      } catch (err) {
        throw mapAnthropicError(err);
      } finally {
        // Consumer stopped early (e.g. user pressed Stop): cancel the HTTP stream.
        if (!finished) stream.abort();
      }
    },

    async testConnection(signal?: AbortSignal) {
      try {
        // Validates the key and that the model id exists, without generating tokens.
        await client.models.retrieve(model, {}, { signal });
      } catch (err) {
        throw mapAnthropicError(err);
      }
    },
  };
}
