import { describe, expect, it } from "vitest";
import { makeItem } from "@/lib/nutrition/test-fixtures";
import type { Meal } from "@/lib/schemas";
import { repeatMeal } from "@/stores/favorites-store";
import { applyMealEdits } from "./meal-editor-dialog";

const meal: Meal = {
  id: "m1",
  createdAt: new Date(2026, 2, 10, 13).toISOString(),
  day: "2026-03-10",
  mealType: "lunch",
  name: "Bowl",
  items: [makeItem("Rice", 150, { calories: 190 })],
  overallConfidence: 0.8,
  aiSwaps: [],
  notes: "",
  thumbnail: null,
  source: "ai",
};

describe("editing saved meals", () => {
  it("moves a meal to another day and time, dropping 0 g items", () => {
    const eatenAt = new Date(2026, 2, 8, 20, 15);
    const edited = applyMealEdits(meal, {
      name: "Dinner bowl",
      mealType: "dinner",
      eatenAt,
      items: [...meal.items, { ...makeItem("Egg", 50, { calories: 70 }), portionG: 0 }],
    });
    expect(edited.id).toBe("m1");
    expect(edited.day).toBe("2026-03-08");
    expect(edited.mealType).toBe("dinner");
    expect(edited.items).toHaveLength(1);
    expect(edited.source).toBe("ai");
  });

  it("logs a past meal again as a new copy", () => {
    let n = 0;
    const copy = repeatMeal(meal, new Date(2026, 2, 12, 9), () => `id${++n}`);
    expect(copy.id).not.toBe(meal.id);
    expect(copy.day).toBe("2026-03-12");
    expect(copy.items[0]?.id).not.toBe(meal.items[0]?.id);
    expect(copy.items[0]?.portionG).toBe(150);
  });
});
