/** Incrementally decode a byte stream into lines. */
async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buffer.indexOf("\n")) !== -1) {
        yield buffer.slice(0, nl).replace(/\r$/, "");
        buffer = buffer.slice(nl + 1);
      }
    }
    buffer += decoder.decode();
    if (buffer.length) yield buffer;
  } finally {
    reader.releaseLock();
  }
}

/** Server-Sent Events: yields each `data:` payload (multi-line data joined). */
export async function* readSSE(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  let data: string[] = [];
  for await (const line of readLines(body)) {
    if (line === "") {
      if (data.length) yield data.join("\n");
      data = [];
    } else if (line.startsWith("data:")) {
      data.push(line.slice(5).replace(/^ /, ""));
    }
    // Comments (":") and other fields (event:, id:) are ignored.
  }
  if (data.length) yield data.join("\n");
}

/** Newline-delimited JSON (Ollama). Yields parsed objects. */
export async function* readNDJSON(body: ReadableStream<Uint8Array>): AsyncGenerator<unknown> {
  for await (const line of readLines(body)) {
    const trimmed = line.trim();
    if (trimmed) yield JSON.parse(trimmed) as unknown;
  }
}
