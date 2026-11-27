"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/ai/errors";

export type StreamStatus = "idle" | "streaming" | "done" | "error";

type Producer = (signal: AbortSignal) => AsyncGenerator<string, void, void>;

/**
 * Consume an async text stream into React state, batching DOM updates to one
 * per animation frame. Supports cancellation; unmount aborts automatically.
 */
export function useTextStream(onDone?: (text: string) => void) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<StreamStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => () => controller.current?.abort(), []);

  const start = useCallback(async (produce: Producer) => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setText("");
    setError(null);
    setStatus("streaming");

    let buffer = "";
    let frame: number | null = null;
    const flush = () => {
      frame = null;
      setText(buffer);
    };

    try {
      for await (const delta of produce(ctrl.signal)) {
        if (ctrl.signal.aborted) break;
        buffer += delta;
        frame ??= requestAnimationFrame(flush);
      }
      if (frame !== null) cancelAnimationFrame(frame);
      setText(buffer);
      setStatus("done");
      if (!ctrl.signal.aborted) onDoneRef.current?.(buffer);
    } catch (err) {
      if (frame !== null) cancelAnimationFrame(frame);
      setText(buffer);
      if (isAbortError(err) || ctrl.signal.aborted) {
        setStatus(buffer ? "done" : "idle");
        return;
      }
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }, []);

  const stop = useCallback(() => controller.current?.abort(), []);
  const reset = useCallback(() => {
    controller.current?.abort();
    setText("");
    setStatus("idle");
    setError(null);
  }, []);

  return { text, status, error, start, stop, reset };
}
