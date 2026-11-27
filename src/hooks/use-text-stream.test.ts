import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AIError } from "@/lib/ai/errors";
import { useTextStream } from "./use-text-stream";

/** A stream that yields `chunks`, then waits until aborted (or throws `end`). */
function producer(chunks: string[], end?: Error) {
  return async function* (signal: AbortSignal) {
    for (const c of chunks) yield c;
    if (end) throw end;
    await new Promise<void>((_, reject) =>
      signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))),
    );
  };
}

describe("useTextStream", () => {
  it("keeps the partial answer when the user presses Stop", async () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => useTextStream(onDone));
    let run: Promise<void> | undefined;
    act(() => {
      run = result.current.start(producer(["Hello ", "world"]));
    });
    await waitFor(() => expect(result.current.text).toBe("Hello world"));
    await act(async () => {
      result.current.stop();
      await run;
    });
    expect(result.current.status).toBe("done");
    expect(onDone).toHaveBeenCalledWith("Hello world");
  });

  it("discards partial output after a mid-stream refusal", async () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => useTextStream(onDone));
    await act(() =>
      result.current.start(producer(["partial"], new AIError("refusal", "anthropic", "declined"))),
    );
    expect(result.current.status).toBe("error");
    expect(result.current.text).toBe("");
    expect(result.current.error).toBe("declined");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("does not let a superseded stream overwrite the new one", async () => {
    const { result } = renderHook(() => useTextStream());
    let first: Promise<void> | undefined;
    act(() => {
      first = result.current.start(producer(["old"]));
    });
    await act(async () => {
      const second = result.current.start(producer(["new"], undefined));
      await first;
      void second;
    });
    await waitFor(() => expect(result.current.text).toBe("new"));
    expect(result.current.status).toBe("streaming");
    act(() => result.current.reset());
  });
});
