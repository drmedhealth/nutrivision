import { NUTRIENT_KEYS, type FoodGroup, type FoodItem, type Nutrients } from "@/lib/schemas";
import { emptyNutrients } from "./totals";

/** Nutrients a person can type in by hand (anything else defaults to 0). */
export const MANUAL_FIELDS = [
  "calories",
  "protein_g",
  "carbs_g",
  "fat_g",
  "fiber_g",
  "sugar_g",
  "sodium_mg",
] as const satisfies readonly (keyof Nutrients)[];
export type ManualField = (typeof MANUAL_FIELDS)[number];

export interface ManualItemInput {
  name: string;
  /** Portion in grams. */
  grams: number;
  /** Whether `values` are per 100 g or for the whole portion. */
  basis: "per100g" | "total";
  values: Partial<Nutrients>;
  foodGroup?: FoodGroup;
  glycemicIndex?: number | null;
}

export type ManualItemResult = { ok: true; item: FoodItem } | { ok: false; error: string };

/**
 * Build a food item from hand-entered (or food-database) values. Stored per
 * 100 g so later portion edits rescale correctly.
 */
export function buildManualItem(input: ManualItemInput, makeId: () => string): ManualItemResult {
  const name = input.name.trim().slice(0, 80);
  if (!name) return { ok: false, error: "Enter a food name." };
  if (!Number.isFinite(input.grams) || input.grams <= 0)
    return { ok: false, error: "Enter a portion greater than 0." };
  if (input.grams > 5000) return { ok: false, error: "Portions are limited to 5,000 g." };

  const per100g = emptyNutrients();
  const factor = input.basis === "per100g" ? 1 : 100 / input.grams;
  for (const k of NUTRIENT_KEYS) {
    const v = input.values[k];
    if (v === undefined) continue;
    if (!Number.isFinite(v) || v < 0) return { ok: false, error: "Values can't be negative." };
    per100g[k] = v * factor;
  }
  return {
    ok: true,
    item: {
      id: makeId(),
      name,
      portionG: Math.round(input.grams),
      per100g,
      confidence: 1,
      glycemicIndex: input.glycemicIndex ?? null,
      foodGroup: input.foodGroup ?? "mixed",
    },
  };
}
