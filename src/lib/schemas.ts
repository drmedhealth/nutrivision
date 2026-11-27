/**
 * Single source of truth for NutriVision domain types and zod schemas.
 *
 * Two families live here:
 *  - LLM contract schemas (`*LLMSchema`): what we ask models to return. They are
 *    deliberately flat and fully "required" (nullable instead of optional) so the
 *    same schema works with Anthropic structured outputs, OpenAI strict
 *    json_schema, Gemini responseJsonSchema and Ollama `format`.
 *  - App domain schemas: what we store in IndexedDB / localStorage.
 */
import { z } from "zod";
import { HEIGHT_CM_RANGE, WEIGHT_KG_RANGE } from "./units";

/* ------------------------------------------------------------------ */
/* Nutrients                                                           */
/* ------------------------------------------------------------------ */

export const NUTRIENT_KEYS = [
  "calories",
  "protein_g",
  "carbs_g",
  "fat_g",
  "fiber_g",
  "sugar_g",
  "saturated_fat_g",
  "sodium_mg",
  "potassium_mg",
  "phosphorus_mg",
  "cholesterol_mg",
  "calcium_mg",
  "iron_mg",
  "vitamin_c_mg",
  "folate_mcg",
] as const;

export type NutrientKey = (typeof NUTRIENT_KEYS)[number];

const nonNegative = z.number().min(0);

export const NutrientsSchema = z.object({
  calories: nonNegative.describe("kcal"),
  protein_g: nonNegative,
  carbs_g: nonNegative.describe("total carbohydrate in grams"),
  fat_g: nonNegative,
  fiber_g: nonNegative,
  sugar_g: nonNegative,
  saturated_fat_g: nonNegative,
  sodium_mg: nonNegative,
  potassium_mg: nonNegative,
  phosphorus_mg: nonNegative,
  cholesterol_mg: nonNegative,
  calcium_mg: nonNegative,
  iron_mg: nonNegative,
  vitamin_c_mg: nonNegative,
  folate_mcg: nonNegative,
});
export type Nutrients = z.infer<typeof NutrientsSchema>;

export const FOOD_GROUPS = [
  "grain",
  "vegetable",
  "fruit",
  "protein",
  "dairy",
  "fat",
  "sweet",
  "beverage",
  "mixed",
] as const;
export const FoodGroupSchema = z.enum(FOOD_GROUPS);
export type FoodGroup = z.infer<typeof FoodGroupSchema>;

/* ------------------------------------------------------------------ */
/* LLM contract: meal analysis                                         */
/* ------------------------------------------------------------------ */

/** Schema sent to the model. Numeric ranges are enforced after parsing. */
export const MealAnalysisLLMSchema = z.object({
  meal_name: z.string().describe("Short descriptive name for the whole meal"),
  items: z
    .array(
      z.object({
        name: z.string(),
        estimated_portion_g: z.number().describe("Estimated edible portion in grams"),
        nutrients: NutrientsSchema.describe("Nutrients for the estimated portion (not per 100 g)"),
        confidence: z.number().describe("0 to 1 confidence in identification and portion"),
        glycemic_index: z
          .number()
          .nullable()
          .describe("Typical glycemic index (0-100) or null if not applicable"),
        food_group: FoodGroupSchema,
      }),
    )
    .describe("Each distinct food item visible in the photo"),
  overall_confidence: z.number().describe("0 to 1"),
  swap_suggestions: z
    .array(
      z.object({
        from: z.string(),
        to: z.string(),
        why: z.string(),
      }),
    )
    .describe("Concrete, condition-aware swaps for this user's profile"),
  notes: z.string().describe("Caveats about the estimate, e.g. hidden oils or sauces"),
});
export type MealAnalysisLLM = z.infer<typeof MealAnalysisLLMSchema>;

/* ------------------------------------------------------------------ */
/* Health profile                                                      */
/* ------------------------------------------------------------------ */

export const GOALS = ["lose", "maintain", "gain", "muscle"] as const;
export const CONDITIONS = [
  "type2_diabetes",
  "pcos",
  "hypertension",
  "ckd",
  "high_cholesterol",
  "pregnancy",
] as const;
export const DIET_STYLES = [
  "omnivore",
  "vegetarian",
  "vegan",
  "pescatarian",
  "keto",
  "halal",
  "kosher",
  "gluten_free",
] as const;
export const ALLERGENS = [
  "peanut",
  "tree_nut",
  "dairy",
  "egg",
  "gluten",
  "soy",
  "fish",
  "shellfish",
  "sesame",
] as const;
export const SEXES = ["female", "male", "unspecified"] as const;
export const ACTIVITY_LEVELS = ["sedentary", "light", "moderate", "active", "very_active"] as const;

export const GoalSchema = z.enum(GOALS);
export const ConditionSchema = z.enum(CONDITIONS);
export const DietStyleSchema = z.enum(DIET_STYLES);
export const AllergenSchema = z.enum(ALLERGENS);

export type Goal = z.infer<typeof GoalSchema>;
export type Condition = z.infer<typeof ConditionSchema>;
export type DietStyle = z.infer<typeof DietStyleSchema>;
export type Allergen = z.infer<typeof AllergenSchema>;
export type Sex = (typeof SEXES)[number];
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const ProfileSchema = z.object({
  name: z.string().max(60),
  sex: z.enum(SEXES),
  age: z.number().int().min(14).max(110),
  heightCm: z.number().min(HEIGHT_CM_RANGE.min).max(HEIGHT_CM_RANGE.max),
  weightKg: z.number().min(WEIGHT_KG_RANGE.min).max(WEIGHT_KG_RANGE.max),
  activity: z.enum(ACTIVITY_LEVELS),
  goal: GoalSchema,
  conditions: z.array(ConditionSchema),
  pregnancyTrimester: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable(),
  allergies: z.array(AllergenSchema),
  dietStyle: DietStyleSchema,
  cuisines: z.string().max(200),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const DEFAULT_PROFILE: Profile = {
  name: "",
  sex: "female",
  age: 32,
  heightCm: 165,
  weightKg: 68,
  activity: "light",
  goal: "maintain",
  conditions: [],
  pregnancyTrimester: null,
  allergies: [],
  dietStyle: "omnivore",
  cuisines: "",
};

/* ------------------------------------------------------------------ */
/* Targets & scoring                                                   */
/* ------------------------------------------------------------------ */

export interface DailyTargets {
  bmr: number;
  tdee: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  sugar_g_max: number;
  saturated_fat_g_max: number;
  sodium_mg_max: number;
  potassium_mg: number;
  /** When true, potassium is a ceiling (CKD) rather than a goal. */
  potassiumIsLimit: boolean;
  phosphorus_mg_max: number | null;
  notes: string[];
}

export type ReasonTone = "positive" | "negative" | "info";

export interface ScoreReason {
  tone: ReasonTone;
  text: string;
  /** Which profile aspect produced this reason (e.g. "hypertension"). */
  source: Condition | "general" | "goal" | "allergy" | "diet";
}

export interface SwapSuggestion {
  from: string;
  to: string;
  why: string;
}

export type MealGrade = "excellent" | "good" | "fair" | "poor";

export interface MealScore {
  score: number;
  /** "na" = not scorable (no food, or only zero-calorie items such as water). */
  grade: MealGrade | "na";
  reasons: ScoreReason[];
  swaps: SwapSuggestion[];
  glycemicLoad: number;
}

/* ------------------------------------------------------------------ */
/* Stored meals                                                        */
/* ------------------------------------------------------------------ */

export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const FoodItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(80),
  portionG: z.number().min(0).max(5000),
  /** Nutrients per 100 g. Portion edits rescale from this. */
  per100g: NutrientsSchema,
  confidence: z.number().min(0).max(1),
  glycemicIndex: z.number().min(0).max(110).nullable(),
  foodGroup: FoodGroupSchema,
});
export type FoodItem = z.infer<typeof FoodItemSchema>;

export const MealSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  /** Local calendar day, YYYY-MM-DD. Indexed in IndexedDB. */
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: z.enum(MEAL_TYPES),
  name: z.string(),
  items: z.array(FoodItemSchema),
  overallConfidence: z.number().min(0).max(1),
  aiSwaps: z.array(z.object({ from: z.string(), to: z.string(), why: z.string() })),
  notes: z.string(),
  thumbnail: z.string().nullable(),
  source: z.enum(["ai", "demo", "manual"]),
});
export type Meal = z.infer<typeof MealSchema>;

/* ------------------------------------------------------------------ */
/* Chat / planner                                                      */
/* ------------------------------------------------------------------ */

export interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export const PLAN_BUDGETS = ["low", "medium", "high"] as const;
export type PlanBudget = (typeof PLAN_BUDGETS)[number];

export interface PlanRequest {
  days: number;
  mealsPerDay: number;
  budget: PlanBudget;
  cuisines: string;
  notes: string;
}

export const ChatTurnSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

export const PlanRequestSchema = z.object({
  days: z.number().int().min(1).max(7),
  mealsPerDay: z.number().int().min(2).max(5),
  budget: z.enum(PLAN_BUDGETS),
  cuisines: z.string().max(200),
  notes: z.string().max(400),
});

/** The latest generated meal plan, kept so it survives a reload. */
export const SavedPlanSchema = z.object({
  text: z.string(),
  request: PlanRequestSchema,
  createdAt: z.string(),
  demo: z.boolean(),
});
export type SavedPlan = z.infer<typeof SavedPlanSchema>;

/* ------------------------------------------------------------------ */
/* Favorites, water, weight                                            */
/* ------------------------------------------------------------------ */

export const FavoriteSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  name: z.string().min(1).max(80),
  mealType: z.enum(MEAL_TYPES),
  items: z.array(FoodItemSchema).min(1),
  thumbnail: z.string().nullable(),
});
export type Favorite = z.infer<typeof FavoriteSchema>;

export const WaterDaySchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ml: z.number().min(0).max(20_000),
});
export type WaterDay = z.infer<typeof WaterDaySchema>;

export const WeightEntrySchema = z.object({
  id: z.string(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kg: z.number().min(30).max(300),
  createdAt: z.string(),
});
export type WeightEntry = z.infer<typeof WeightEntrySchema>;
