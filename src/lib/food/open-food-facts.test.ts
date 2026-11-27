import { afterEach, describe, expect, it, vi } from "vitest";
import {
  __clearSearchCache,
  fetchProduct,
  mapProduct,
  normalizeBarcode,
  searchFoods,
} from "./open-food-facts";

const NUTELLA = {
  code: "3017620422003",
  product_name: "Nutella",
  brands: "Ferrero, Nutella",
  serving_quantity: "15",
  serving_size: "15 g",
  nutriments: {
    "energy-kcal_100g": 539,
    proteins_100g: 6.3,
    carbohydrates_100g: 57.5,
    fat_100g: 30.9,
    "saturated-fat_100g": 10.6,
    sugars_100g: 56.3,
    salt_100g: 0.107,
    fiber_100g: "3.4",
  },
};

describe("mapProduct", () => {
  it("maps per-100 g nutriments and converts units", () => {
    const c = mapProduct(NUTELLA);
    expect(c).not.toBeNull();
    expect(c?.name).toBe("Nutella");
    expect(c?.brand).toBe("Ferrero");
    expect(c?.per100g.calories).toBe(539);
    expect(c?.per100g.fiber_g).toBe(3.4);
    expect(c?.per100g.sodium_mg).toBeCloseTo(42.8, 1); // from salt
    expect(c?.servingG).toBe(15);
    expect(c?.servingLabel).toBe("15 g");
    expect(c?.hasNutrition).toBe(true);
  });

  it("derives per-100 g values from per-serving data when needed", () => {
    const c = mapProduct({
      product_name: "Bar",
      serving_quantity: 40,
      nutriments: { "energy-kcal_serving": 200, proteins_serving: 10, sodium_serving: 0.1 },
    });
    expect(c?.per100g.calories).toBe(500);
    expect(c?.per100g.protein_g).toBe(25);
    expect(c?.per100g.sodium_mg).toBe(250);
  });

  it("falls back to kJ energy and rejects nameless products", () => {
    expect(
      mapProduct({ product_name: "Juice", nutriments: { energy_100g: 418.4 } })?.per100g.calories,
    ).toBe(100);
    expect(mapProduct({ nutriments: {} })).toBeNull();
    expect(mapProduct({ product_name: "Mystery" })?.hasNutrition).toBe(false);
  });
});

describe("normalizeBarcode", () => {
  it("accepts 8–14 digit codes", () => {
    expect(normalizeBarcode("3017 6204-22003")).toBe("3017620422003");
    expect(normalizeBarcode("1234")).toBeNull();
    expect(normalizeBarcode("abc12345678")).toBeNull();
  });
});

describe("network calls", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    __clearSearchCache();
  });

  it("looks up a product by barcode with the v2 API", async () => {
    const fetchMock = vi.fn(async (_url: string) =>
      Response.json({ status: 1, product: NUTELLA }, { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const c = await fetchProduct("3017620422003");
    expect(c?.name).toBe("Nutella");
    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(
      /^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/3017620422003\.json/,
    );
  });

  it("returns null for unknown products", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ status: 0 }, { status: 404 })),
    );
    expect(await fetchProduct("00000000")).toBeNull();
  });

  it("caches search results per query and skips products without nutrition", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ products: [NUTELLA, { product_name: "Empty" }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const first = await searchFoods("nutella");
    const second = await searchFoods("  Nutella ");
    expect(first).toHaveLength(1);
    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await searchFoods("n")).toEqual([]);
  });
});
