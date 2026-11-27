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
