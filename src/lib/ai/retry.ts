import { sleep } from "@/lib/utils/sleep";
import { AIError, isAbortError } from "./errors";

export interface RetryOptions {
  retries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  signal?: AbortSignal;
  onRetry?: (attempt: number, error: AIError, delayMs: number) => void;
  /** A Retry-After longer than this fails fast instead of silently waiting (default 30 s). */
  maxRetryAfterMs?: number;
  /** Injectable for tests. */
  random?: () => number;
}

/**
 * Retry an async operation with exponential backoff + full jitter. Only
 * transient failures (429, 5xx, network) are retried; auth errors, refusals,
 * validation failures and aborts fail fast.
 */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  opts: RetryOptions = {},
): Promise<T> {
  const {
    retries = 2,
    baseDelayMs = 800,
    maxDelayMs = 8000,
    signal,
    onRetry,
    maxRetryAfterMs = 30_000,
    random = Math.random,
  } = opts;
  let attempt = 0;
  for (;;) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) throw err;
      if (!(err instanceof AIError) || !err.retryable || attempt >= retries) throw err;
      // e.g. a daily quota exhausted: waiting minutes behind a spinner is worse than failing now.
      if ((err.retryAfterMs ?? 0) > maxRetryAfterMs) throw err;
      const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
      const delay = Math.max(err.retryAfterMs ?? 0, Math.round(backoff * (0.5 + random() / 2)));
      onRetry?.(attempt + 1, err, delay);
      await sleep(delay, signal);
      attempt++;
    }
  }
}
