import { describe, expect, it } from "vitest";
import { SAMPLE_MEALS } from "@/features/demo/sample-meals";
import { DEFAULT_PROFILE, MealAnalysisLLMSchema, MealSchema, ProfileSchema } from "./schemas";

describe("schemas", () => {
  it("accepts the default profile", () => {
    expect(ProfileSchema.safeParse(DEFAULT_PROFILE).success).toBe(true);
  });

  it("rejects out-of-range and malformed profiles", () => {
    expect(ProfileSchema.safeParse({ ...DEFAULT_PROFILE, age: 5 }).success).toBe(false);
    expect(ProfileSchema.safeParse({ ...DEFAULT_PROFILE, weightKg: Number.NaN }).success).toBe(
      false,
    );
    expect(ProfileSchema.safeParse({ ...DEFAULT_PROFILE, conditions: ["flu"] }).success).toBe(
      false,
    );
  });

  it("validates every bundled demo analysis against the LLM contract", () => {
    for (const s of SAMPLE_MEALS)
      expect(MealAnalysisLLMSchema.safeParse(s.analysis).success).toBe(true);
  });

  it("rejects LLM output with missing or negative nutrients", () => {
    const base = SAMPLE_MEALS[0]?.analysis;
    expect(base).toBeDefined();
    if (!base) return;
    const item = base.items[0];
    if (!item) return;
    const bad = { ...base, items: [{ ...item, nutrients: { ...item.nutrients, calories: -5 } }] };
    expect(MealAnalysisLLMSchema.safeParse(bad).success).toBe(false);
    const { meal_name: _omit, ...missing } = base;
    expect(MealAnalysisLLMSchema.safeParse(missing).success).toBe(false);
  });

  it("enforces the stored meal day format", () => {
    const meal = {
      id: "1",
      createdAt: new Date().toISOString(),
      day: "2026-11-27",
      mealType: "lunch",
      name: "x",
      items: [],
      overallConfidence: 0.5,
      aiSwaps: [],
      notes: "",
      thumbnail: null,
      source: "manual",
    };
    expect(MealSchema.safeParse(meal).success).toBe(true);
    expect(MealSchema.safeParse({ ...meal, day: "27/11/2026" }).success).toBe(false);
  });
});
