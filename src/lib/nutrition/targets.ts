import type { ActivityLevel, DailyTargets, Profile, Sex } from "@/lib/schemas";

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** Extra energy needs per trimester (IOM / EFSA consensus values). */
const PREGNANCY_KCAL: Record<1 | 2 | 3, number> = { 1: 0, 2: 340, 3: 452 };

const SEX_CONSTANT: Record<Sex, number> = { male: 5, female: -161, unspecified: -78 };

/**
 * Mifflin-St Jeor resting energy expenditure.
 * BMR = 10·kg + 6.25·cm − 5·age + s, where s = +5 (male) / −161 (female).
 * "unspecified" uses the midpoint of the two constants.
 */
export function mifflinStJeor(input: {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
}): number {
  return 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + SEX_CONSTANT[input.sex];
}

const round = (n: number, step = 1) => Math.round(n / step) * step;

/**
 * Derive daily targets from a profile. Conservative, guideline-based defaults;
 * a registered dietitian should individualise these, especially for CKD and pregnancy.
 */
export function computeTargets(profile: Profile): DailyTargets {
  const notes: string[] = [];
  const has = (c: Profile["conditions"][number]) => profile.conditions.includes(c);
  const pregnant = has("pregnancy");

  const bmr = mifflinStJeor(profile);
  const tdee = bmr * ACTIVITY_FACTORS[profile.activity];

  let calories = tdee;
  switch (profile.goal) {
    case "lose":
      calories = tdee - 500;
      break;
    case "gain":
      calories = tdee + 300;
      break;
    case "muscle":
      calories = tdee + 250;
      break;
    case "maintain":
      break;
  }

  if (pregnant) {
    // Weight loss is not advised in pregnancy; never apply a deficit.
    calories = Math.max(calories, tdee) + PREGNANCY_KCAL[profile.pregnancyTrimester ?? 1];
    if (profile.goal === "lose") {
      notes.push(
        "Calorie deficit disabled during pregnancy. Discuss weight goals with your care team.",
      );
    }
  }

  const floor = profile.sex === "male" ? 1500 : 1200;
  if (calories < floor) {
    calories = floor;
    notes.push(`Calories raised to a safe minimum of ${floor} kcal.`);
  }

  // Protein (g per kg body weight)
  let proteinPerKg = 1.0;
  if (profile.goal === "lose") proteinPerKg = 1.4;
  if (profile.goal === "gain") proteinPerKg = 1.4;
  if (profile.goal === "muscle") proteinPerKg = 1.8;
  if (pregnant) proteinPerKg = Math.max(proteinPerKg, 1.1);
  if (has("ckd")) {
    proteinPerKg = 0.8;
    notes.push(
      "CKD: protein set to 0.8 g/kg (non-dialysis guidance). Needs differ by stage and dialysis status; follow your renal dietitian.",
    );
  }
  if (has("ckd") && pregnant) {
    notes.push(
      "CKD in pregnancy is high-risk: protein and energy must be set by your renal and obstetric team, not by this estimate.",
    );
  }
  const protein_g = proteinPerKg * profile.weightKg;
  const proteinKcal = protein_g * 4;

  // Fat & carbs
  const keto = profile.dietStyle === "keto";
  let fatShare = keto ? 0.7 : 0.3;
  let carbShareCap = 1;
  if (has("type2_diabetes") || has("pcos")) {
    carbShareCap = 0.4;
    notes.push("Carbohydrates capped at ~40% of energy, prioritising low-GI, high-fibre sources.");
  }
  if (keto) carbShareCap = Math.min(carbShareCap, 0.06);

  let fat_g = (calories * fatShare) / 9;
  let carbs_g = Math.max(0, (calories - proteinKcal - fat_g * 9) / 4);
  const carbCap = (calories * carbShareCap) / 4;
  if (carbs_g > carbCap) {
    carbs_g = carbCap;
    // Redistribute the remaining energy to fat to keep calories consistent.
    fat_g = Math.max(0, (calories - proteinKcal - carbs_g * 4) / 9);
    fatShare = (fat_g * 9) / calories;
  }

  const fiber_g = Math.max(25, (14 * calories) / 1000) + (pregnant ? 3 : 0);
  const sugar_g_max =
    has("type2_diabetes") || has("pcos") ? 25 : Math.min(50, (calories * 0.1) / 4);
  const saturated_fat_g_max = has("high_cholesterol")
    ? (calories * 0.06) / 9
    : (calories * 0.1) / 9;

  const lowSodium = has("hypertension") || has("ckd");
  const sodium_mg_max = lowSodium ? 1500 : 2300;
  if (has("hypertension")) notes.push("Hypertension: sodium limited to 1,500 mg/day (DASH-style).");

  const potassiumIsLimit = has("ckd");
  const potassium_mg = potassiumIsLimit ? 2000 : profile.sex === "male" ? 3400 : 2600;
  const phosphorus_mg_max = has("ckd") ? 900 : null;
  if (has("ckd"))
    notes.push("CKD: potassium (~2,000 mg) and phosphorus (~900 mg) treated as limits.");
  if (pregnant) {
    notes.push(
      "Pregnancy: aim for 600 mcg folate, 27 mg iron and adequate iodine; avoid high-mercury fish.",
    );
  }

  return {
    bmr: round(bmr),
    tdee: round(tdee),
    calories: round(calories, 10),
    protein_g: round(protein_g),
    carbs_g: round(carbs_g),
    fat_g: round(fat_g),
    fiber_g: round(fiber_g),
    sugar_g_max: round(sugar_g_max),
    saturated_fat_g_max: round(saturated_fat_g_max),
    sodium_mg_max,
    potassium_mg,
    potassiumIsLimit,
    phosphorus_mg_max,
    notes,
  };
}
