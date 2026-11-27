import { NUTRIENT_KEYS, type FoodItem, type MealAnalysisLLM, type Nutrients } from "@/lib/schemas";

export function emptyNutrients(): Nutrients {
  return Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])) as Nutrients;
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  const out = emptyNutrients();
  for (const k of NUTRIENT_KEYS) out[k] = a[k] + b[k];
  return out;
}

export function scaleNutrients(n: Nutrients, factor: number): Nutrients {
  const out = emptyNutrients();
  for (const k of NUTRIENT_KEYS) out[k] = n[k] * factor;
  return out;
}

/** Nutrients contributed by one item at its current portion. */
export function itemNutrients(item: Pick<FoodItem, "per100g" | "portionG">): Nutrients {
  return scaleNutrients(item.per100g, Math.max(0, item.portionG) / 100);
}

export function sumItems(items: readonly Pick<FoodItem, "per100g" | "portionG">[]): Nutrients {
  return items.reduce((acc, item) => addNutrients(acc, itemNutrients(item)), emptyNutrients());
}

export function sumNutrients(list: readonly Nutrients[]): Nutrients {
  return list.reduce(addNutrients, emptyNutrients());
}

/** Rounds every nutrient for display/storage (1 decimal for small values). */
export function roundNutrients(n: Nutrients): Nutrients {
  const out = emptyNutrients();
  for (const k of NUTRIENT_KEYS) {
    const v = n[k];
    out[k] = Math.abs(v) < 10 ? Math.round(v * 10) / 10 : Math.round(v);
  }
  return out;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Glycaemic load = Σ GI × available carbs (g) / 100.
 * Available carbs = total carbs − fibre.
 */
export function glycemicLoad(
  items: readonly Pick<FoodItem, "per100g" | "portionG" | "glycemicIndex">[],
): number {
  let gl = 0;
  for (const item of items) {
    if (item.glycemicIndex === null) continue;
    const n = itemNutrients(item);
    const available = Math.max(0, n.carbs_g - n.fiber_g);
    gl += (item.glycemicIndex * available) / 100;
  }
  return Math.round(gl * 10) / 10;
}

/**
 * Convert a validated LLM analysis into stored food items (per-100 g basis so
 * portion edits recalculate linearly). Values are clamped defensively.
 */
export function toFoodItems(analysis: MealAnalysisLLM, makeId: () => string): FoodItem[] {
  return analysis.items
    .filter((i) => i.name.trim().length > 0)
    .map((i) => {
      // Round first so per-100 g × stored portion reproduces the model's totals exactly.
      const portion = Math.round(clamp(i.estimated_portion_g, 1, 5000));
      const per100g = emptyNutrients();
      for (const k of NUTRIENT_KEYS) per100g[k] = Math.max(0, i.nutrients[k]) * (100 / portion);
      return {
        id: makeId(),
        name: i.name.trim().slice(0, 80),
        portionG: portion,
        per100g,
        confidence: clamp(i.confidence, 0, 1),
        glycemicIndex: i.glycemic_index === null ? null : clamp(i.glycemic_index, 0, 110),
        foodGroup: i.food_group,
      };
    });
}

/** Macro energy split, used by the charts and the 3D burst. */
export function macroEnergy(n: Pick<Nutrients, "protein_g" | "carbs_g" | "fat_g">) {
  const protein = n.protein_g * 4;
  const carbs = n.carbs_g * 4;
  const fat = n.fat_g * 9;
  const total = protein + carbs + fat;
  return {
    protein,
    carbs,
    fat,
    total,
    share: {
      protein: total ? protein / total : 0,
      carbs: total ? carbs / total : 0,
      fat: total ? fat / total : 0,
    },
  };
}
