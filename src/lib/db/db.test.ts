import { describe, expect, it } from "vitest";
import { makeItem } from "@/lib/nutrition/test-fixtures";
import type { Meal } from "@/lib/schemas";
import { clearMeals, getLoggedDays, getMealsInRange, putMeal } from "./meals";
import {
  clearAllRecords,
  getChatHistory,
  getSavedPlan,
  getWater,
  getWeights,
  putWeight,
  saveChatHistory,
  savePlan,
  setWater,
} from "./records";

const meal = (id: string, day: string): Meal => ({
  id,
  createdAt: `${day}T12:00:00.000Z`,
  day,
  mealType: "lunch",
  name: id,
  items: [makeItem("Rice", 100, { calories: 130 })],
  overallConfidence: 1,
  aiSwaps: [],
  notes: "",
  thumbnail: null,
  source: "manual",
});

describe("IndexedDB records", () => {
  it("loads meals by day range and lists logged days beyond a week", async () => {
    await clearMeals();
    await putMeal(meal("a", "2026-01-01"));
    await putMeal(meal("b", "2026-02-15"));
    await putMeal(meal("c", "2026-02-20"));
    expect((await getMealsInRange("2026-02-01", "2026-02-28")).map((m) => m.id)).toEqual([
      "b",
      "c",
    ]);
    expect(await getLoggedDays()).toEqual(["2026-01-01", "2026-02-15", "2026-02-20"]);
  });

  it("persists the latest plan and chat history, and clears them", async () => {
    await savePlan({
      text: "## Day 1",
      request: { days: 1, mealsPerDay: 3, budget: "low", cuisines: "", notes: "" },
      createdAt: "2026-01-01T00:00:00.000Z",
      demo: true,
    });
    await saveChatHistory([{ id: "1", role: "user", content: "hi" }]);
    expect((await getSavedPlan())?.text).toBe("## Day 1");
    expect(await getChatHistory()).toHaveLength(1);
    await savePlan(null);
    await saveChatHistory([]);
    expect(await getSavedPlan()).toBeNull();
    expect(await getChatHistory()).toEqual([]);
  });

  it("stores water per day and weight entries sorted by day", async () => {
    await setWater("2026-03-01", 750);
    expect(await getWater("2026-03-01")).toBe(750);
    expect(await getWater("2026-03-02")).toBe(0);
    await putWeight({ id: "w2", day: "2026-03-05", kg: 70, createdAt: "x" });
    await putWeight({ id: "w1", day: "2026-03-01", kg: 71, createdAt: "x" });
    expect((await getWeights()).map((w) => w.id)).toEqual(["w1", "w2"]);
    await clearAllRecords();
    expect(await getWeights()).toEqual([]);
    expect(await getWater("2026-03-01")).toBe(0);
  });
});
