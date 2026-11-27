import { describe, expect, it } from "vitest";
import { DEMO_PLAN } from "@/features/demo/sample-meals";
import { parseShoppingList, stripShoppingList } from "./parse-plan";

describe("plan parsing", () => {
  it("extracts categorised shopping items", () => {
    const items = parseShoppingList(DEMO_PLAN);
    expect(items.length).toBeGreaterThan(10);
    expect(items).toContainEqual({ name: "Rolled oats", quantity: "500 g", category: "Grains" });
    expect(items).toContainEqual({ name: "Chia seeds", quantity: "", category: "Pantry" });
  });

  it("stops at the next section and strips the list from the body", () => {
    const stripped = stripShoppingList(DEMO_PLAN);
    expect(stripped).not.toMatch(/Shopping list/);
    expect(stripped).toMatch(/## Notes/);
    expect(parseShoppingList("## Day 1\n- eggs")).toEqual([]);
  });
});

describe("parsePlanMeals", () => {
  it("extracts each planned meal with calories and protein", async () => {
    const { buildDemoPlan } = await import("@/features/demo/sample-meals");
    const { parsePlanMeals } = await import("./parse-plan");
    const meals = parsePlanMeals(buildDemoPlan(2));
    expect(meals).toHaveLength(6);
    expect(meals[0]).toMatchObject({
      day: 1,
      mealType: "breakfast",
      title: "Overnight oats with berries",
      kcal: 380,
      protein: 18,
    });
    expect(meals[0]?.details).toMatch(/rolled oats/);
    expect(meals[5]).toMatchObject({ day: 2, mealType: "dinner" });
  });

  it("handles snacks and missing numbers", async () => {
    const { parsePlanMeals } = await import("./parse-plan");
    const meals = parsePlanMeals(
      "## Day 1\n### Snack 1: Apple\n- 1 apple\n## Shopping list\n### Produce\n- Apple: 1",
    );
    expect(meals).toEqual([
      { day: 1, mealType: "snack", title: "Apple", kcal: null, protein: null, details: "1 apple" },
    ]);
  });
});

describe("buildDemoPlan", () => {
  it("respects the requested number of days", async () => {
    const { buildDemoPlan } = await import("@/features/demo/sample-meals");
    for (const n of [1, 3, 7]) {
      expect(buildDemoPlan(n).match(/^## Day \d+/gm)).toHaveLength(n);
    }
    expect(buildDemoPlan(1)).toMatch(/## Shopping list/);
  });
});
