import { PROVIDERS } from "./providers";
import type { ProviderId } from "./types";

export type AIErrorCode =
  | "auth"
  | "rate_limit"
  | "bad_request"
  | "not_found"
  | "server"
  | "network"
  | "cors"
  | "aborted"
  | "refusal"
  | "truncated"
  | "invalid_response"
  | "no_key";

export class AIError extends Error {
  readonly code: AIErrorCode;
  readonly provider: ProviderId;
  readonly status?: number;
  /** Suggested wait before retrying (ms), parsed from Retry-After when present. */
  readonly retryAfterMs?: number;

  constructor(
    code: AIErrorCode,
    provider: ProviderId,
    message: string,
    opts: { status?: number; retryAfterMs?: number; cause?: unknown } = {},
  ) {
    super(message, { cause: opts.cause });
    this.name = "AIError";
    this.code = code;
    this.provider = provider;
    this.status = opts.status;
    this.retryAfterMs = opts.retryAfterMs;
  }

  get retryable(): boolean {
    return this.code === "rate_limit" || this.code === "server" || this.code === "network";
  }
}

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError") ||
    (err instanceof AIError && err.code === "aborted")
  );
}

function parseRetryAfter(value: string | null | undefined): number | undefined {
  if (!value) return undefined;
  const secs = Number(value);
  if (Number.isFinite(secs)) return Math.max(0, secs * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}

/** Friendly, provider-specific message for each error class. */
export function friendlyMessage(code: AIErrorCode, provider: ProviderId, detail?: string): string {
  const label = PROVIDERS[provider].label;
  switch (code) {
    case "auth":
      return `${label} rejected the API key (401/403). Check the key in Settings and make sure it has access to this model.`;
    case "rate_limit":
      return `${label} rate limit reached (429). Wait a moment and try again, or check your plan's quota.`;
    case "not_found":
      return `${label} could not find that model. Check the model name in Settings.${detail ? ` (${detail})` : ""}`;
    case "bad_request":
      return `${label} rejected the request${detail ? `: ${detail}` : "."}`;
    case "server":
      return `${label} is having trouble right now (5xx). Please retry shortly.`;
    case "cors":
      return provider === "ollama"
        ? 'Couldn\'t reach Ollama. Make sure it is running and allows this site: set OLLAMA_ORIGINS (e.g. OLLAMA_ORIGINS="https://your-site.com,http://localhost:3000") and restart Ollama.'
        : `The browser blocked the request to ${label} (network or CORS error). Check your connection, any ad-blocker, and that this provider allows browser requests.`;
    case "network":
      return `Network error while contacting ${label}. Check your connection and try again.`;
    case "aborted":
      return "Request cancelled.";
    case "refusal":
      return `${label} declined to answer this request. Try a different photo or rephrase.`;
    case "truncated":
      return `${label}'s response was cut off before it finished. Try again or use a model with a larger output limit.`;
    case "invalid_response":
      return `${label} returned a response NutriVision couldn't understand${detail ? ` (${detail})` : ""}. Try again or switch models.`;
    case "no_key":
      return `Add your ${label} API key in Settings, or switch on demo mode.`;
  }
}

/**
 * Mask anything that looks like an API key in provider-supplied error text,
 * so a key echoed back by a provider never reaches toasts, logs or the DOM.
 */
export function redactSecrets(text: string): string {
  return text
    .replace(/\b(sk-(?:ant-|or-|proj-)?)[A-Za-z0-9_-]{8,}/g, "$1[redacted]")
    .replace(/\bAIza[A-Za-z0-9_-]{20,}/g, "AIza[redacted]")
    .replace(/(bearer\s+)[A-Za-z0-9._-]{12,}/gi, "$1[redacted]")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[redacted]");
}

/** Map an HTTP failure into a typed AIError. */
export async function errorFromResponse(provider: ProviderId, res: Response): Promise<AIError> {
  let detail = "";
  try {
    const text = await res.text();
    try {
      const body: unknown = JSON.parse(text);
      detail = extractErrorDetail(body) ?? text.slice(0, 200);
    } catch {
      detail = text.slice(0, 200);
    }
  } catch {
    // ignore unreadable body
  }
  detail = redactSecrets(detail);
  const status = res.status;
  const retryAfterMs = parseRetryAfter(res.headers.get("retry-after"));
  let code: AIErrorCode = "bad_request";
  if (status === 401 || status === 403) code = "auth";
  else if (status === 404) code = "not_found";
  else if (status === 429) code = "rate_limit";
  else if (status >= 500) code = "server";
  // Gemini reports bad keys as 400 INVALID_ARGUMENT.
  if (status === 400 && /api[_ ]?key/i.test(detail)) code = "auth";
  return new AIError(code, provider, friendlyMessage(code, provider, detail), {
    status,
    retryAfterMs,
  });
}

function extractErrorDetail(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const err = b.error;
  if (typeof err === "string") return err;
  if (err && typeof err === "object") {
    const msg = (err as Record<string, unknown>).message;
    if (typeof msg === "string") return msg;
  }
  if (typeof b.message === "string") return b.message;
  return undefined;
}

/** Wrap a fetch() rejection (network/CORS/abort). */
export function errorFromFetchFailure(provider: ProviderId, err: unknown): AIError {
  if (err instanceof AIError) return err;
  if (isAbortError(err))
    return new AIError("aborted", provider, friendlyMessage("aborted", provider), { cause: err });
  // A body that isn't valid JSON (e.g. a malformed stream chunk) is a bad response, not a
  // network failure, and retrying it won't help.
  if (err instanceof SyntaxError)
    return new AIError(
      "invalid_response",
      provider,
      friendlyMessage("invalid_response", provider),
      {
        cause: err,
      },
    );
  // Browsers surface CORS failures and offline errors identically as TypeError.
  const code: AIErrorCode = err instanceof TypeError ? "cors" : "network";
  return new AIError(code, provider, friendlyMessage(code, provider), { cause: err });
}
