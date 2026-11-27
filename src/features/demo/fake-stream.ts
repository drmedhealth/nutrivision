import { sleep } from "@/lib/utils/sleep";

/** Simulates a streaming LLM response for demo mode (word-sized chunks). */
export async function* fakeStream(
  text: string,
  signal?: AbortSignal,
  delayMs = 14,
): AsyncGenerator<string, void, void> {
  const tokens = text.match(/\S+\s*|\s+/g) ?? [];
  for (const token of tokens) {
    await sleep(delayMs, signal);
    yield token;
  }
}
