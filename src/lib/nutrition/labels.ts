import type {
  ActivityLevel,
  Allergen,
  Condition,
  DietStyle,
  Goal,
  MealType,
  NutrientKey,
} from "@/lib/schemas";

export const GOAL_LABELS: Record<Goal, string> = {
  lose: "Lose weight",
  maintain: "Maintain",
  gain: "Gain weight",
  muscle: "Build muscle",
};

export const CONDITION_LABELS: Record<Condition, string> = {
  type2_diabetes: "Type 2 diabetes",
  pcos: "PCOS",
  hypertension: "Hypertension",
  ckd: "Chronic kidney disease",
  high_cholesterol: "High cholesterol",
  pregnancy: "Pregnancy",
};

export const DIET_LABELS: Record<DietStyle, string> = {
  omnivore: "No restriction",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  pescatarian: "Pescatarian",
  keto: "Keto",
  halal: "Halal",
  kosher: "Kosher",
  gluten_free: "Gluten-free",
};

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  peanut: "Peanut",
  tree_nut: "Tree nuts",
  dairy: "Dairy",
  egg: "Egg",
  gluten: "Gluten",
  soy: "Soy",
  fish: "Fish",
  shellfish: "Shellfish",
  sesame: "Sesame",
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Sedentary (desk job)",
  light: "Light (1–3 workouts/wk)",
  moderate: "Moderate (3–5/wk)",
  active: "Active (6–7/wk)",
  very_active: "Very active (physical job)",
};

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export const NUTRIENT_META: Record<NutrientKey, { label: string; unit: string }> = {
  calories: { label: "Calories", unit: "kcal" },
  protein_g: { label: "Protein", unit: "g" },
  carbs_g: { label: "Carbs", unit: "g" },
  fat_g: { label: "Fat", unit: "g" },
  fiber_g: { label: "Fiber", unit: "g" },
  sugar_g: { label: "Sugar", unit: "g" },
  saturated_fat_g: { label: "Sat. fat", unit: "g" },
  sodium_mg: { label: "Sodium", unit: "mg" },
  potassium_mg: { label: "Potassium", unit: "mg" },
  phosphorus_mg: { label: "Phosphorus", unit: "mg" },
  cholesterol_mg: { label: "Cholesterol", unit: "mg" },
  calcium_mg: { label: "Calcium", unit: "mg" },
  iron_mg: { label: "Iron", unit: "mg" },
  vitamin_c_mg: { label: "Vitamin C", unit: "mg" },
  folate_mcg: { label: "Folate", unit: "mcg" },
};

export function formatNutrient(key: NutrientKey, value: number): string {
  const { unit } = NUTRIENT_META[key];
  const v = value < 10 && unit !== "kcal" ? value.toFixed(1) : Math.round(value).toLocaleString();
  return `${v} ${unit}`;
}
