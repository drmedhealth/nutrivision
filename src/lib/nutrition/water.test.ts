import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE } from "@/lib/schemas";
import { computeWaterGoal, waterGoal } from "./water";

describe("water goal", () => {
  it("scales with body weight and rounds to 50 ml", () => {
    expect(computeWaterGoal({ ...DEFAULT_PROFILE, weightKg: 70, activity: "light" })).toBe(2450);
  });

  it("adds for activity and pregnancy, within 1.5–4 L", () => {
    expect(
      computeWaterGoal({
        ...DEFAULT_PROFILE,
        weightKg: 70,
        activity: "very_active",
        conditions: ["pregnancy"],
      }),
    ).toBe(3450);
    expect(computeWaterGoal({ ...DEFAULT_PROFILE, weightKg: 35 })).toBe(1500);
    expect(computeWaterGoal({ ...DEFAULT_PROFILE, weightKg: 200 })).toBe(4000);
  });

  it("prefers the user's own goal", () => {
    expect(waterGoal(DEFAULT_PROFILE, 3000)).toBe(3000);
  });
});
