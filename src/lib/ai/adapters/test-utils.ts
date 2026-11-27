import { vi } from "vitest";

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

export function streamResponse(chunks: string[]): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const c of chunks) controller.enqueue(enc.encode(c));
      controller.close();
    },
  });
  return new Response(body, { status: 200 });
}

/** A typed fetch mock that records calls and returns queued responses. */
export function mockFetch(...responses: (Response | Error)[]) {
  const queue = [...responses];
  const fn = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
    const next = queue.shift();
    if (!next) throw new Error("No more mocked responses");
    if (next instanceof Error) throw next;
    return next;
  });
  const body = (i = 0) =>
    JSON.parse(String(fn.mock.calls[i]?.[1]?.body ?? "{}")) as Record<string, unknown>;
  const url = (i = 0) => String(fn.mock.calls[i]?.[0]);
  const headers = (i = 0) => (fn.mock.calls[i]?.[1]?.headers ?? {}) as Record<string, string>;
  return { fetch: fn as unknown as typeof fetch, fn, body, url, headers };
}

export async function collect(gen: AsyncGenerator<string>): Promise<string> {
  let out = "";
  for await (const t of gen) out += t;
  return out;
}
