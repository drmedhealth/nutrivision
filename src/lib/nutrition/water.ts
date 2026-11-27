import type { Profile } from "@/lib/schemas";

/**
 * Daily fluid goal from drinks (ml): ~35 ml per kg body weight, more for very
 * active people and in pregnancy, clamped to 1.5–4 L and rounded to 50 ml.
 * A rough heuristic; kidney, heart or liver conditions may need limits instead.
 */
export function computeWaterGoal(profile: Pick<Profile, "weightKg" | "activity" | "conditions">) {
  let ml = profile.weightKg * 35;
  if (profile.activity === "active") ml += 350;
  if (profile.activity === "very_active") ml += 700;
  if (profile.conditions.includes("pregnancy")) ml += 300;
  ml = Math.min(4000, Math.max(1500, ml));
  return Math.round(ml / 50) * 50;
}

/** The goal to use: the user's override when set, else the computed goal. */
export function waterGoal(
  profile: Pick<Profile, "weightKg" | "activity" | "conditions">,
  override: number | null,
): number {
  return override ?? computeWaterGoal(profile);
}
