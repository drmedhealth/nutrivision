import { ANALYSIS_USER_PROMPT, analysisSystemPrompt } from "@/lib/ai/prompts";
import type { AIProvider } from "@/lib/ai/types";
import { THUMBNAIL_DIMENSION, compressImage } from "@/lib/image/compress";
import { toFoodItems } from "@/lib/nutrition/totals";
import {
  MealAnalysisLLMSchema,
  type DailyTargets,
  type MealAnalysisLLM,
  type MealType,
  type Profile,
} from "@/lib/schemas";
import { guessMealType } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { sleep } from "@/lib/utils/sleep";
import type { AnalysisDraft } from "@/stores/analysis-store";
import type { SampleMeal } from "@/features/demo/sample-meals";

export function draftFromAnalysis(
  analysis: MealAnalysisLLM,
  opts: {
    imageDataUrl: string | null;
    thumbnail: string | null;
    source: AnalysisDraft["source"];
    mealType?: MealType;
  },
): AnalysisDraft {
  return {
    name: analysis.meal_name.trim() || "Meal",
    mealType: opts.mealType ?? guessMealType(),
    items: toFoodItems(analysis, createId),
    overallConfidence: Math.min(1, Math.max(0, analysis.overall_confidence)),
    aiSwaps: analysis.swap_suggestions.slice(0, 4),
    notes: analysis.notes,
    imageDataUrl: opts.imageDataUrl,
    thumbnail: opts.thumbnail,
    source: opts.source,
  };
}

/** Compress the photo, send it to the vision model and convert the validated result into a draft. */
export async function analyzePhoto(
  file: Blob,
  provider: AIProvider,
  ctx: {
    profile: Profile;
    targets: DailyTargets;
    signal?: AbortSignal;
    onPreview?: (dataUrl: string) => void;
  },
): Promise<AnalysisDraft> {
  const image = await compressImage(file);
  ctx.onPreview?.(image.dataUrl);
  const thumb = await compressImage(file, {
    maxDimension: THUMBNAIL_DIMENSION,
    quality: 0.7,
    maxBytes: 40_000,
  });
  const analysis = await provider.generateJSON(
    MealAnalysisLLMSchema,
    [{ role: "user", content: ANALYSIS_USER_PROMPT }],
    [{ base64: image.base64, mediaType: image.mediaType }],
    {
      system: analysisSystemPrompt(ctx.profile, ctx.targets),
      schemaName: "meal_analysis",
      signal: ctx.signal,
      maxTokens: 16000,
    },
  );
  return draftFromAnalysis(analysis, {
    imageDataUrl: image.dataUrl,
    thumbnail: thumb.dataUrl,
    source: "ai",
  });
}

/** Demo mode: simulate model latency and return the pre-computed analysis. */
export async function analyzeSample(
  sample: SampleMeal,
  signal?: AbortSignal,
): Promise<AnalysisDraft> {
  await sleep(1100, signal);
  return draftFromAnalysis(sample.analysis, {
    imageDataUrl: sample.image,
    thumbnail: sample.image,
    source: "demo",
  });
}
