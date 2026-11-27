import { describe, expect, it, vi } from "vitest";
import { AIError } from "./errors";
import { withRetry } from "./retry";

const transient = () => new AIError("rate_limit", "openai", "429");

describe("withRetry", () => {
  it("retries transient errors with exponential backoff", async () => {
    vi.useFakeTimers();
    const fn = vi
      .fn()
      .mockRejectedValueOnce(transient())
      .mockRejectedValueOnce(transient())
      .mockResolvedValue("ok");
    const onRetry = vi.fn();
    const p = withRetry(fn, { retries: 2, baseDelayMs: 100, random: () => 1, onRetry });
    await vi.runAllTimersAsync();
    await expect(p).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
    expect(onRetry.mock.calls.map((c) => c[2])).toEqual([100, 200]);
    vi.useRealTimers();
  });

  it("honours Retry-After when it is longer than the backoff", async () => {
    vi.useFakeTimers();
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new AIError("rate_limit", "anthropic", "429", { retryAfterMs: 3000 }))
      .mockResolvedValue(1);
    const onRetry = vi.fn();
    const p = withRetry(fn, { baseDelayMs: 100, onRetry });
    await vi.runAllTimersAsync();
    await p;
    expect(onRetry.mock.calls[0]?.[2]).toBe(3000);
    vi.useRealTimers();
  });

  it("does not retry auth errors", async () => {
    const fn = vi.fn().mockRejectedValue(new AIError("auth", "gemini", "bad key"));
    await expect(withRetry(fn)).rejects.toMatchObject({ code: "auth" });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("gives up after the retry budget", async () => {
    const fn = vi.fn().mockRejectedValue(new AIError("server", "openai", "500"));
    await expect(withRetry(fn, { retries: 1, baseDelayMs: 1 })).rejects.toMatchObject({
      code: "server",
    });
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("stops waiting when aborted", async () => {
    const ctrl = new AbortController();
    const fn = vi.fn().mockRejectedValue(transient());
    const p = withRetry(fn, { baseDelayMs: 10_000, signal: ctrl.signal });
    await Promise.resolve();
    ctrl.abort();
    await expect(p).rejects.toBeDefined();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("withRetry Retry-After cap", () => {
  it("fails fast instead of sleeping behind a very long Retry-After", async () => {
    const err = new AIError("rate_limit", "openai", "429", { retryAfterMs: 3_600_000 });
    const fn = vi.fn().mockRejectedValue(err);
    await expect(withRetry(fn, { retries: 2 })).rejects.toBe(err);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
