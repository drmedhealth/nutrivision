import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, type Profile } from "@/lib/schemas";
import { scoreMeal, gradeFor } from "./scoring";
import { computeTargets } from "./targets";
import { makeItem } from "./test-fixtures";

const p = (patch: Partial<Profile> = {}): Profile => ({ ...DEFAULT_PROFILE, ...patch });
const score = (items: Parameters<typeof scoreMeal>[0], profile: Profile) =>
  scoreMeal(items, profile, computeTargets(profile));

const salmonBowl = [
  makeItem("Grilled salmon", 140, {
    calories: 290,
    protein_g: 31,
    fat_g: 18,
    saturated_fat_g: 3,
    sodium_mg: 85,
    potassium_mg: 530,
    phosphorus_mg: 350,
  }),
  makeItem(
    "Quinoa",
    150,
    { calories: 180, protein_g: 7, carbs_g: 32, fiber_g: 4, potassium_mg: 260, phosphorus_mg: 230 },
    { glycemicIndex: 53 },
  ),
  makeItem(
    "Spinach",
    80,
    { calories: 20, fiber_g: 4, carbs_g: 3, folate_mcg: 150, iron_mg: 2 },
    { glycemicIndex: 15 },
  ),
];

const burgerMeal = [
  makeItem(
    "Cheeseburger",
    220,
    {
      calories: 560,
      protein_g: 30,
      carbs_g: 42,
      fat_g: 30,
      fiber_g: 2,
      sugar_g: 9,
      saturated_fat_g: 13,
      sodium_mg: 1080,
      potassium_mg: 450,
      phosphorus_mg: 380,
    },
    { glycemicIndex: 66 },
  ),
  makeItem(
    "French fries",
    115,
    {
      calories: 360,
      protein_g: 4,
      carbs_g: 47,
      fat_g: 17,
      fiber_g: 4,
      saturated_fat_g: 2.5,
      sodium_mg: 260,
      potassium_mg: 690,
    },
    { glycemicIndex: 75 },
  ),
  makeItem(
    "Cola",
    400,
    { calories: 168, carbs_g: 42, sugar_g: 42, phosphorus_mg: 44 },
    { glycemicIndex: 63 },
  ),
];

describe("scoreMeal", () => {
  it("scores a balanced meal above a fast-food meal", () => {
    const profile = p();
    expect(score(salmonBowl, profile).score).toBeGreaterThan(score(burgerMeal, profile).score);
  });

  it("returns 0 with guidance for an empty meal", () => {
    const s = score([], p());
    expect(s.score).toBe(0);
    expect(s.reasons[0]?.text).toMatch(/add at least one/i);
  });

  it("flags high glycaemic load for type 2 diabetes and suggests swaps", () => {
    const s = score(burgerMeal, p({ conditions: ["type2_diabetes"] }));
    expect(s.glycemicLoad).toBeGreaterThan(20);
    expect(s.reasons.some((r) => r.source === "type2_diabetes" && r.tone === "negative")).toBe(
      true,
    );
    expect(s.swaps.some((sw) => sw.from === "Cola")).toBe(true);
  });

  it("rewards low glycaemic load for PCOS", () => {
    const s = score(salmonBowl, p({ conditions: ["pcos"] }));
    expect(s.reasons.some((r) => r.source === "pcos" && r.tone === "positive")).toBe(true);
  });

  it("penalises sodium for hypertension", () => {
    const base = score(burgerMeal, p()).score;
    const htn = score(burgerMeal, p({ conditions: ["hypertension"] }));
    expect(htn.score).toBeLessThan(base);
    expect(htn.reasons.some((r) => r.source === "hypertension" && /sodium/i.test(r.text))).toBe(
      true,
    );
  });

  it("checks potassium and phosphorus for CKD and recommends a renal dietitian", () => {
    const s = score(burgerMeal, p({ conditions: ["ckd"] }));
    const texts = s.reasons
      .filter((r) => r.source === "ckd")
      .map((r) => r.text)
      .join(" ");
    expect(texts).toMatch(/potassium/i);
    expect(texts).toMatch(/renal dietitian/i);
  });

  it("flags saturated fat for high cholesterol", () => {
    const s = score(burgerMeal, p({ conditions: ["high_cholesterol"] }));
    expect(
      s.reasons.some((r) => r.source === "high_cholesterol" && /saturated/i.test(r.text)),
    ).toBe(true);
  });

  it("warns about unsafe foods in pregnancy", () => {
    const sushi = [makeItem("Salmon sushi", 200, { calories: 300, protein_g: 15, carbs_g: 45 })];
    const s = score(sushi, p({ conditions: ["pregnancy"], pregnancyTrimester: 2 }));
    expect(s.reasons.some((r) => r.source === "pregnancy" && /listeria/i.test(r.text))).toBe(true);
  });

  it("flags allergens and diet conflicts", () => {
    const s = score(burgerMeal, p({ allergies: ["dairy"], dietStyle: "vegetarian" }));
    expect(s.reasons.some((r) => r.source === "allergy")).toBe(true);
    expect(s.reasons.some((r) => r.source === "diet")).toBe(true);
  });

  it("applies keto net-carb rules", () => {
    const s = score(burgerMeal, p({ dietStyle: "keto" }));
    expect(s.reasons.some((r) => r.source === "diet" && /net carbs/i.test(r.text))).toBe(true);
  });

  it("merges and de-duplicates AI swaps, clamping the score to 0..100", () => {
    const profile = p({
      conditions: ["type2_diabetes", "hypertension", "ckd", "high_cholesterol"],
      allergies: ["dairy", "gluten"],
      dietStyle: "vegan",
    });
    const ai = [{ from: "Cola", to: "sparkling water with citrus", why: "dup" }];
    const s = scoreMeal(burgerMeal, profile, computeTargets(profile), ai);
    expect(s.score).toBeGreaterThanOrEqual(0);
    expect(s.score).toBeLessThanOrEqual(100);
    expect(
      s.swaps.filter((x) => x.from === "Cola" && x.to === "sparkling water with citrus"),
    ).toHaveLength(1);
  });

  it("maps scores to grades", () => {
    expect(gradeFor(90)).toBe("excellent");
    expect(gradeFor(70)).toBe("good");
    expect(gradeFor(50)).toBe("fair");
    expect(gradeFor(10)).toBe("poor");
  });
});

describe("keyword matching false positives", () => {
  it("does not treat eggplant, butternut or peanut butter as egg/dairy, but keeps cheesecake", async () => {
    const { matches, ALLERGEN_KEYWORDS, DIET_CONFLICTS } = await import("./keywords");
    expect(matches("Grilled eggplant", ALLERGEN_KEYWORDS.egg)).toBeUndefined();
    expect(matches("Scrambled eggs", ALLERGEN_KEYWORDS.egg)).toBe("egg");
    expect(matches("Roast butternut squash", ALLERGEN_KEYWORDS.dairy)).toBeUndefined();
    expect(matches("Peanut butter toast", ALLERGEN_KEYWORDS.dairy)).toBeUndefined();
    expect(matches("Coconut milk curry", ALLERGEN_KEYWORDS.dairy)).toBeUndefined();
    expect(matches("Garlic butter prawns", ALLERGEN_KEYWORDS.dairy)).toBe("butter");
    expect(matches("New York cheesecake", ALLERGEN_KEYWORDS.dairy)).toBe("cheese");
    expect(matches("Beef hamburger", DIET_CONFLICTS.halal ?? [])).toBeUndefined();
    expect(matches("Honey-glazed ham", DIET_CONFLICTS.halal ?? [])).toBe("ham");
    expect(matches("Salad with red wine vinegar", DIET_CONFLICTS.halal ?? [])).toBeUndefined();
  });
});

describe("pregnancy food safety", () => {
  it("flags smoked salmon and deli meats", () => {
    const preg = p({ conditions: ["pregnancy"], pregnancyTrimester: 2 });
    const result = score(
      [
        makeItem("Smoked salmon bagel", 150, { calories: 380, protein_g: 20, carbs_g: 45 }),
        makeItem("Deli meat sandwich", 180, { calories: 420, protein_g: 22, carbs_g: 40 }),
      ],
      preg,
    );
    const warnings = result.reasons.filter(
      (r) => r.source === "pregnancy" && r.tone === "negative",
    );
    expect(warnings).toHaveLength(2);
    expect(warnings[0]?.text).toMatch(/listeria/);
  });
});

describe("glycaemic load with unknown GI", () => {
  it("does not call a carb-heavy meal 'low GL' when GI estimates are missing", () => {
    const diabetic = p({ conditions: ["type2_diabetes"] });
    const result = score(
      [
        makeItem("Pastry", 120, {
          calories: 450,
          carbs_g: 55,
          sugar_g: 20,
          fat_g: 22,
          protein_g: 6,
        }),
      ],
      diabetic,
    );
    const texts = result.reasons.filter((r) => r.source === "type2_diabetes").map((r) => r.text);
    expect(texts.some((t) => /Low glycaemic load/.test(t))).toBe(false);
    expect(texts.some((t) => /no glycaemic-index estimate/.test(t))).toBe(true);
  });
});

describe("zero-gram and zero-calorie items", () => {
  it("ignores items at 0 g for allergen and pregnancy rules", () => {
    const profile = p({ allergies: ["peanut"], conditions: ["pregnancy"] });
    const result = score(
      [
        makeItem("Rice", 150, { calories: 190, carbs_g: 42 }),
        { ...makeItem("Peanut sauce", 30, { calories: 120, fat_g: 10 }), portionG: 0 },
        { ...makeItem("Sushi", 100, { calories: 150 }), portionG: 0 },
      ],
      profile,
    );
    expect(result.reasons.some((r) => r.source === "allergy")).toBe(false);
    expect(result.reasons.some((r) => r.source === "pregnancy" && r.tone === "negative")).toBe(
      false,
    );
  });

  it("treats a meal whose items are all 0 g as unscorable", () => {
    const result = score([{ ...makeItem("Rice", 100, { calories: 130 }), portionG: 0 }], p());
    expect(result.grade).toBe("na");
  });

  it("gives water or black coffee an n/a score instead of 0/poor", () => {
    const result = score(
      [makeItem("Water", 500, {}), makeItem("Black coffee", 240, { potassium_mg: 110 })],
      p(),
    );
    expect(result.grade).toBe("na");
    expect(result.reasons[0]?.text).toMatch(/nothing to score/);
  });

  it("still flags allergens on zero-calorie items", () => {
    const result = score(
      [makeItem("Peanut flavored water", 500, {})],
      p({ allergies: ["peanut"] }),
    );
    expect(result.grade).toBe("na");
    expect(result.reasons.some((r) => r.source === "allergy")).toBe(true);
  });
});
