import {
  ALLERGEN_LABELS,
  CONDITION_LABELS,
  DIET_LABELS,
  GOAL_LABELS,
  MEAL_TYPE_LABELS,
} from "@/lib/nutrition/labels";
import { roundNutrients, sumItems } from "@/lib/nutrition/totals";
import type { DailyTargets, Meal, PlanRequest, Profile } from "@/lib/schemas";

const SAFETY = `You are not a doctor or registered dietitian. Your output is an estimate for general education, not medical advice. For chronic kidney disease, pregnancy, eating disorders, or medication interactions, remind the user to consult a registered dietitian or their clinician.`;

export function profileSummary(profile: Profile, targets: DailyTargets): string {
  const conditions = profile.conditions.length
    ? profile.conditions
        .map((c) =>
          c === "pregnancy" && profile.pregnancyTrimester
            ? `${CONDITION_LABELS[c]} (trimester ${profile.pregnancyTrimester})`
            : CONDITION_LABELS[c],
        )
        .join(", ")
    : "none reported";
  const allergies = profile.allergies.length
    ? profile.allergies.map((a) => ALLERGEN_LABELS[a]).join(", ")
    : "none reported";
  return [
    `Goal: ${GOAL_LABELS[profile.goal]}`,
    `Conditions: ${conditions}`,
    `Allergies: ${allergies}`,
    `Diet style: ${DIET_LABELS[profile.dietStyle]}`,
    profile.cuisines ? `Preferred cuisines: ${profile.cuisines}` : null,
    `Sex ${profile.sex}, age ${profile.age}, ${profile.heightCm} cm, ${profile.weightKg} kg, activity ${profile.activity}`,
    `Daily targets: ${targets.calories} kcal, protein ${targets.protein_g} g, carbs ${targets.carbs_g} g, fat ${targets.fat_g} g, fibre ≥${targets.fiber_g} g, sugar ≤${targets.sugar_g_max} g, sodium ≤${targets.sodium_mg_max} mg${targets.potassiumIsLimit ? `, potassium ≤${targets.potassium_mg} mg` : ""}${targets.phosphorus_mg_max ? `, phosphorus ≤${targets.phosphorus_mg_max} mg` : ""}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function analysisSystemPrompt(profile: Profile, targets: DailyTargets): string {
  return `You are NutriVision, an expert food-recognition and nutrition-estimation assistant.

Task: identify every distinct food or drink in the photo, estimate each edible portion in grams, and estimate nutrients FOR THAT PORTION using standard food-composition data (USDA FoodData Central / McCance & Widdowson style values).

Rules:
- Estimate portions from visual cues (plate ≈ 26 cm, fork ≈ 19 cm, hand size). Include visible oils, sauces and dressings as separate items when meaningful.
- confidence: 0–1, lower it when the food is ambiguous, occluded or portion-hard.
- glycemic_index: typical GI for carbohydrate foods, null for foods with negligible carbs.
- swap_suggestions: 0–4 concrete, culturally sensible swaps tailored to this user's conditions, allergies and diet. Each "from" must be an item in this meal.
- notes: if the user lists allergies, name any item that commonly contains those allergens even when not visible (e.g. pesto → tree nuts, sauces → dairy/gluten). If the user is pregnant, name any pregnancy food-safety concern (raw or undercooked fish, meat or eggs, unpasteurised cheese, deli meats, high-mercury fish, alcohol).
- If the image contains no food, return an empty items array and explain in notes.
- Never invent precision: round grams to the nearest 5 g.

User profile:
${profileSummary(profile, targets)}

${SAFETY}`;
}

export const ANALYSIS_USER_PROMPT =
  "Analyse this meal photo and return the structured nutrition estimate.";

export function plannerSystemPrompt(profile: Profile, targets: DailyTargets): string {
  return `You are NutriVision's meal planner. Create practical, affordable, culturally appropriate meal plans that fit the user's targets and medical context.

User profile:
${profileSummary(profile, targets)}

Format (Markdown, nothing before the first heading):
## Day 1
### Breakfast: <dish name> (~<kcal> kcal, <protein> g protein)
- one-line description with key portions
(repeat for each meal, then)
**Day total:** ~<kcal> kcal · P <g> · C <g> · F <g>

After the last day, add:
## Shopping list
- <item>: <quantity>
(group items under ### Produce, ### Protein, ### Dairy, ### Grains, ### Pantry, ### Frozen as relevant)

## Notes
- 2–4 short bullet tips specific to the user's conditions.

Strictly avoid the user's allergens and respect their diet style. ${SAFETY}`;
}

export function plannerUserPrompt(req: PlanRequest): string {
  return `Plan ${req.days} day(s) with ${req.mealsPerDay} meals per day. Budget: ${req.budget}. Cuisines: ${req.cuisines || "any"}. ${req.notes ? `Extra requests: ${req.notes}` : ""}`.trim();
}

export function chatSystemPrompt(
  profile: Profile,
  targets: DailyTargets,
  todaysMeals: readonly Meal[],
): string {
  const total = roundNutrients(sumItems(todaysMeals.flatMap((m) => m.items)));
  const mealLines = todaysMeals.length
    ? todaysMeals
        .map((m) => {
          const t = roundNutrients(sumItems(m.items));
          return `- ${MEAL_TYPE_LABELS[m.mealType]}: ${m.name} (${m.items.map((i) => `${i.name} ${i.portionG} g`).join(", ")}): ${t.calories} kcal, P ${t.protein_g} g, C ${t.carbs_g} g, F ${t.fat_g} g, sodium ${t.sodium_mg} mg`;
        })
        .join("\n")
    : "- No meals logged yet today.";
  return `You are "Ask NutriVision", a warm, concise nutrition coach. Ground every answer in the user's profile and today's log below. Use specific numbers from the log when relevant. Keep answers under 180 words unless asked for more; use short paragraphs or bullets. Latency-sensitive; begin your visible answer immediately.

User profile:
${profileSummary(profile, targets)}

Today's log:
${mealLines}
Today's totals: ${total.calories} kcal, protein ${total.protein_g} g, carbs ${total.carbs_g} g, fat ${total.fat_g} g, fibre ${total.fiber_g} g, sugar ${total.sugar_g} g, sodium ${total.sodium_mg} mg, potassium ${total.potassium_mg} mg.

${SAFETY}`;
}
