import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, type Profile } from "@/lib/schemas";
import { computeTargets, mifflinStJeor } from "./targets";

const profile = (patch: Partial<Profile> = {}): Profile => ({ ...DEFAULT_PROFILE, ...patch });

describe("mifflinStJeor", () => {
  it("matches the published equation for men", () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780
    expect(mifflinStJeor({ sex: "male", weightKg: 80, heightCm: 180, age: 30 })).toBe(1780);
  });

  it("matches the published equation for women", () => {
    // 10*60 + 6.25*165 - 5*40 - 161 = 1270.25
    expect(mifflinStJeor({ sex: "female", weightKg: 60, heightCm: 165, age: 40 })).toBeCloseTo(
      1270.25,
    );
  });

  it("uses the midpoint constant when sex is unspecified", () => {
    const m = mifflinStJeor({ sex: "male", weightKg: 70, heightCm: 170, age: 35 });
    const f = mifflinStJeor({ sex: "female", weightKg: 70, heightCm: 170, age: 35 });
    const u = mifflinStJeor({ sex: "unspecified", weightKg: 70, heightCm: 170, age: 35 });
    expect(u).toBeCloseTo((m + f) / 2);
  });
});

describe("computeTargets", () => {
  it("applies activity factor and goal adjustments", () => {
    const base = profile({
      sex: "male",
      weightKg: 80,
      heightCm: 180,
      age: 30,
      activity: "moderate",
      goal: "maintain",
    });
    const maintain = computeTargets(base);
    expect(maintain.bmr).toBe(1780);
    expect(maintain.tdee).toBe(Math.round(1780 * 1.55));
    expect(computeTargets({ ...base, goal: "lose" }).calories).toBe(
      Math.round((1780 * 1.55 - 500) / 10) * 10,
    );
    expect(computeTargets({ ...base, goal: "gain" }).calories).toBeGreaterThan(maintain.calories);
  });

  it("never drops below a safe calorie floor", () => {
    const t = computeTargets(
      profile({
        sex: "female",
        weightKg: 40,
        heightCm: 145,
        age: 80,
        activity: "sedentary",
        goal: "lose",
      }),
    );
    expect(t.calories).toBe(1200);
    expect(t.notes.join(" ")).toMatch(/safe minimum/);
  });

  it("disables deficits and adds energy in pregnancy", () => {
    const base = profile({ goal: "lose", conditions: ["pregnancy"], pregnancyTrimester: 3 });
    const t = computeTargets(base);
    expect(t.calories).toBeGreaterThanOrEqual(Math.round(t.tdee + 452) - 10);
    expect(t.notes.join(" ")).toMatch(/pregnancy/i);
  });

  it("limits protein, potassium and phosphorus for CKD", () => {
    const t = computeTargets(profile({ weightKg: 70, conditions: ["ckd"], goal: "muscle" }));
    expect(t.protein_g).toBe(56);
    expect(t.potassiumIsLimit).toBe(true);
    expect(t.phosphorus_mg_max).toBe(900);
    expect(t.sodium_mg_max).toBe(1500);
  });

  it("caps carbohydrate share for diabetes and keto", () => {
    const diabetic = computeTargets(profile({ conditions: ["type2_diabetes"] }));
    expect((diabetic.carbs_g * 4) / diabetic.calories).toBeLessThanOrEqual(0.41);
    expect(diabetic.sugar_g_max).toBe(25);
    const keto = computeTargets(profile({ dietStyle: "keto" }));
    expect(keto.carbs_g).toBeLessThan(40);
  });

  it("keeps macro energy roughly equal to the calorie target", () => {
    const t = computeTargets(profile({ goal: "maintain" }));
    const energy = t.protein_g * 4 + t.carbs_g * 4 + t.fat_g * 9;
    expect(Math.abs(energy - t.calories)).toBeLessThan(30);
  });
});

describe("CKD with pregnancy", () => {
  it("adds an explicit care-team note", () => {
    const t = computeTargets(profile({ conditions: ["ckd", "pregnancy"], pregnancyTrimester: 2 }));
    expect(t.notes.some((n) => /CKD in pregnancy is high-risk/.test(n))).toBe(true);
  });
});
