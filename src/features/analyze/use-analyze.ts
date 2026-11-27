"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { toast } from "sonner";
import { isAbortError } from "@/lib/ai/errors";
import type { SampleMeal } from "@/features/demo/sample-meals";
import { useTargets } from "@/features/profile/use-targets";
import { getActiveProvider } from "@/features/settings/active-provider";
import { useAnalysisStore } from "@/stores/analysis-store";
import { useProfileStore } from "@/stores/profile-store";
import { analyzePhoto, analyzeSample } from "./analyze-service";

/** Abort any in-flight run and return a fresh controller. */
function renew(ref: RefObject<AbortController | null>): AbortController {
  ref.current?.abort();
  const ctrl = new AbortController();
  ref.current = ctrl;
  return ctrl;
}

function handleError(err: unknown) {
  if (isAbortError(err)) {
    useAnalysisStore.getState().reset();
    return;
  }
  const message = err instanceof Error ? err.message : "Analysis failed.";
  useAnalysisStore.getState().fail(message);
  toast.error(message);
}

/** Orchestrates an analysis run with cancellation (a new run or unmount aborts the old one). */
export function useAnalyze() {
  const profile = useProfileStore((s) => s.profile);
  const targets = useTargets();
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const analyzeFile = useCallback(
    async (file: Blob) => {
      const ctrl = renew(controller);
      useAnalysisStore.getState().start(null);
      try {
        const provider = await getActiveProvider();
        const draft = await analyzePhoto(file, provider, {
          profile,
          targets,
          signal: ctrl.signal,
          onPreview: (url) => useAnalysisStore.setState({ pendingImage: url }),
        });
        if (draft.items.length === 0)
          toast.warning("No food detected. You can add items manually.");
        useAnalysisStore.getState().succeed(draft);
      } catch (err) {
        handleError(err);
      }
    },
    [profile, targets],
  );

  const analyzeDemo = useCallback(async (sample: SampleMeal) => {
    const ctrl = renew(controller);
    useAnalysisStore.getState().start(sample.image);
    try {
      useAnalysisStore.getState().succeed(await analyzeSample(sample, ctrl.signal));
    } catch (err) {
      handleError(err);
    }
  }, []);

  const cancel = useCallback(() => controller.current?.abort(), []);

  return { analyzeFile, analyzeDemo, cancel };
}
