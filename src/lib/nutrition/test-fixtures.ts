import type { FoodItem, Nutrients } from "@/lib/schemas";
import { emptyNutrients } from "./totals";

/** Build a food item from nutrients given for its portion. Test helper. */
export function makeItem(
  name: string,
  portionG: number,
  perPortion: Partial<Nutrients>,
  extra: Partial<FoodItem> = {},
): FoodItem {
  const per100g = emptyNutrients();
  for (const [k, v] of Object.entries(perPortion) as [keyof Nutrients, number][])
    per100g[k] = (v * 100) / portionG;
  return {
    id: name,
    name,
    portionG,
    per100g,
    confidence: 0.9,
    glycemicIndex: null,
    foodGroup: "mixed",
    ...extra,
  };
}
