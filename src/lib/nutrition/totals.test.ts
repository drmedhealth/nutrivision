import { describe, expect, it } from "vitest";
import type { MealAnalysisLLM } from "@/lib/schemas";
import { makeItem } from "./test-fixtures";
import {
  glycemicLoad,
  itemNutrients,
  macroEnergy,
  roundNutrients,
  sumItems,
  toFoodItems,
} from "./totals";

describe("totals recalculation", () => {
  it("sums items at their portions", () => {
    const items = [
      makeItem("rice", 150, { calories: 195, carbs_g: 42 }),
      makeItem("chicken", 100, { calories: 165, protein_g: 31 }),
    ];
    const t = sumItems(items);
    expect(t.calories).toBeCloseTo(360);
    expect(t.protein_g).toBeCloseTo(31);
    expect(t.carbs_g).toBeCloseTo(42);
  });

  it("rescales linearly when a portion is edited", () => {
    const rice = makeItem("rice", 150, { calories: 195, carbs_g: 42 });
    const doubled = { ...rice, portionG: 300 };
    expect(itemNutrients(doubled).calories).toBeCloseTo(390);
    expect(itemNutrients({ ...rice, portionG: 0 }).calories).toBe(0);
  });

  it("treats negative portions as zero", () => {
    expect(
      itemNutrients({ ...makeItem("x", 100, { calories: 100 }), portionG: -50 }).calories,
    ).toBe(0);
  });

  it("computes glycaemic load from available carbs", () => {
    // GI 70 × (40 g carbs − 4 g fibre) / 100 = 25.2
    const bread = makeItem("bread", 100, { carbs_g: 40, fiber_g: 4 }, { glycemicIndex: 70 });
    const chicken = makeItem("chicken", 100, { protein_g: 30 });
    expect(glycemicLoad([bread, chicken])).toBeCloseTo(25.2);
  });

  it("rounds for display", () => {
    const r = roundNutrients({ ...sumItems([]), calories: 123.6, iron_mg: 2.345 });
    expect(r.calories).toBe(124);
    expect(r.iron_mg).toBe(2.3);
  });

  it("splits macro energy", () => {
    const e = macroEnergy({ protein_g: 25, carbs_g: 25, fat_g: 0 });
    expect(e.total).toBe(200);
    expect(e.share.protein).toBe(0.5);
    expect(macroEnergy({ protein_g: 0, carbs_g: 0, fat_g: 0 }).share.fat).toBe(0);
  });

  it("converts and clamps LLM analysis into per-100 g items", () => {
    const zero = sumItems([]);
    const analysis: MealAnalysisLLM = {
      meal_name: "Test",
      overall_confidence: 0.8,
      notes: "",
      swap_suggestions: [],
      items: [
        {
          name: "  Oats ",
          estimated_portion_g: 50,
          nutrients: { ...zero, calories: 190 },
          confidence: 1.4,
          glycemic_index: 130,
          food_group: "grain",
        },
        {
          name: "",
          estimated_portion_g: 10,
          nutrients: zero,
          confidence: 0.5,
          glycemic_index: null,
          food_group: "fat",
        },
      ],
    };
    let n = 0;
    const items = toFoodItems(analysis, () => `id-${n++}`);
    expect(items).toHaveLength(1);
    expect(items[0]?.name).toBe("Oats");
    expect(items[0]?.per100g.calories).toBeCloseTo(380);
    expect(items[0]?.confidence).toBe(1);
    expect(items[0]?.glycemicIndex).toBe(110);
  });
});

describe("toFoodItems portion rounding", () => {
  it("keeps the model's nutrient totals when the portion is rounded for storage", () => {
    const zero = sumItems([]);
    const items = toFoodItems(
      {
        meal_name: "Oil",
        overall_confidence: 0.8,
        notes: "",
        swap_suggestions: [],
        items: [
          {
            name: "Olive oil",
            estimated_portion_g: 1.4,
            nutrients: { ...zero, calories: 12.4, fat_g: 1.4 },
            confidence: 0.6,
            glycemic_index: null,
            food_group: "fat",
          },
        ],
      },
      () => "id",
    );
    const item = items[0];
    expect(item?.portionG).toBe(1);
    expect(item && itemNutrients(item).calories).toBeCloseTo(12.4);
    expect(item && itemNutrients(item).fat_g).toBeCloseTo(1.4);
  });
});
