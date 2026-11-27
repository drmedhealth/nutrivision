import { describe, expect, it } from "vitest";
import { makeItem } from "@/lib/nutrition/test-fixtures";
import type { AnalysisDraft } from "@/stores/analysis-store";
import { mealFromDraft } from "./analyze-view";

const draft = (items: AnalysisDraft["items"]): AnalysisDraft => ({
  name: "",
  mealType: "dinner",
  items,
  overallConfidence: 1,
  aiSwaps: [],
  notes: "",
  imageDataUrl: null,
  thumbnail: null,
  source: "manual",
});

describe("mealFromDraft", () => {
  it("drops 0 g items and logs to the chosen (past) day", () => {
    const eatenAt = new Date(2026, 0, 15, 19, 30);
    const meal = mealFromDraft(
      draft([
        makeItem("Pasta", 200, { calories: 300 }),
        { ...makeItem("Cheese", 20, { calories: 80 }), portionG: 0 },
      ]),
      eatenAt,
      "id1",
    );
    expect(meal.items.map((i) => i.name)).toEqual(["Pasta"]);
    expect(meal.day).toBe("2026-01-15");
    expect(meal.createdAt).toBe(eatenAt.toISOString());
    expect(meal.name).toBe("Pasta");
  });
});
