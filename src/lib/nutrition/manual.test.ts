import { describe, expect, it } from "vitest";
import { buildManualItem } from "./manual";
import { itemNutrients } from "./totals";

const id = () => "x";

describe("buildManualItem", () => {
  it("stores per-100 g values as given", () => {
    const r = buildManualItem(
      { name: "Oats", grams: 50, basis: "per100g", values: { calories: 380, protein_g: 13 } },
      id,
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.item.per100g.calories).toBe(380);
    expect(itemNutrients(r.item).calories).toBe(190);
  });

  it("converts whole-portion values to per-100 g", () => {
    const r = buildManualItem(
      { name: "Sandwich", grams: 200, basis: "total", values: { calories: 450, fat_g: 18 } },
      id,
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.item.per100g.calories).toBe(225);
    expect(itemNutrients(r.item).fat_g).toBe(18);
    expect(r.item.confidence).toBe(1);
  });

  it("rejects empty names, zero portions and negative values", () => {
    expect(buildManualItem({ name: " ", grams: 10, basis: "total", values: {} }, id).ok).toBe(
      false,
    );
    expect(buildManualItem({ name: "A", grams: 0, basis: "total", values: {} }, id).ok).toBe(false);
    expect(
      buildManualItem({ name: "A", grams: 10, basis: "total", values: { calories: -1 } }, id).ok,
    ).toBe(false);
  });
});
