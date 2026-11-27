"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AIError, isAbortError } from "@/lib/ai/errors";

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

  useEffect(
    () => () => {
      controller.current?.abort();
      controller.current = null;
    },
    [],
  );

  const start = useCallback(async (produce: Producer) => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setText("");
    setError(null);
    setStatus("streaming");

    let buffer = "";
    let frame: number | null = null;
    // A newer start() supersedes this run; it must then leave shared state alone.
    const current = () => controller.current === ctrl;
    const flush = () => {
      frame = null;
      if (current()) setText(buffer);
    };

    try {
      for await (const delta of produce(ctrl.signal)) {
        if (ctrl.signal.aborted) break;
        buffer += delta;
        frame ??= requestAnimationFrame(flush);
      }
      if (frame !== null) cancelAnimationFrame(frame);
      if (!current()) return;
      setText(buffer);
      setStatus("done");
      // Completed, or stopped by the user: keep what was generated.
      if (buffer) onDoneRef.current?.(buffer);
    } catch (err) {
      if (frame !== null) cancelAnimationFrame(frame);
      if (!current()) return;
      if (isAbortError(err) || ctrl.signal.aborted) {
        setText(buffer);
        setStatus(buffer ? "done" : "idle");
        if (buffer) onDoneRef.current?.(buffer);
        return;
      }
      // A refusal mid-stream means the partial output must be discarded, not shown as an answer.
      setText(err instanceof AIError && err.code === "refusal" ? "" : buffer);
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }, []);

  const stop = useCallback(() => controller.current?.abort(), []);
  const reset = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setText("");
    setStatus("idle");
    setError(null);
  }, []);

  return { text, status, error, start, stop, reset };
}
