import type { MealAnalysisLLM, Nutrients } from "@/lib/schemas";

/**
 * Pre-computed analyses used by demo mode, so the full experience works
 * without an API key. Values approximate USDA FoodData Central entries.
 */
export interface SampleMeal {
  id: string;
  title: string;
  image: string;
  analysis: MealAnalysisLLM;
}

const n = (v: Partial<Nutrients>): Nutrients => ({
  calories: 0,
  protein_g: 0,
  carbs_g: 0,
  fat_g: 0,
  fiber_g: 0,
  sugar_g: 0,
  saturated_fat_g: 0,
  sodium_mg: 0,
  potassium_mg: 0,
  phosphorus_mg: 0,
  cholesterol_mg: 0,
  calcium_mg: 0,
  iron_mg: 0,
  vitamin_c_mg: 0,
  folate_mcg: 0,
  ...v,
});

export const SAMPLE_MEALS: readonly SampleMeal[] = [
  {
    id: "salmon-bowl",
    title: "Salmon power bowl",
    image: "/demo/salmon-bowl.svg",
    analysis: {
      meal_name: "Salmon, quinoa & greens bowl",
      overall_confidence: 0.86,
      notes: "Dressing estimated as one tablespoon of sesame-soy vinaigrette.",
      swap_suggestions: [],
      items: [
        {
          name: "Grilled salmon",
          estimated_portion_g: 140,
          confidence: 0.9,
          glycemic_index: null,
          food_group: "protein",
          nutrients: n({
            calories: 290,
            protein_g: 31,
            fat_g: 18,
            saturated_fat_g: 3.4,
            sodium_mg: 85,
            potassium_mg: 530,
            phosphorus_mg: 350,
            cholesterol_mg: 88,
            calcium_mg: 20,
            iron_mg: 0.5,
            folate_mcg: 35,
          }),
        },
        {
          name: "Quinoa",
          estimated_portion_g: 150,
          confidence: 0.85,
          glycemic_index: 53,
          food_group: "grain",
          nutrients: n({
            calories: 180,
            protein_g: 6.6,
            carbs_g: 32,
            fat_g: 2.9,
            fiber_g: 4.2,
            sugar_g: 1.3,
            saturated_fat_g: 0.3,
            sodium_mg: 10,
            potassium_mg: 260,
            phosphorus_mg: 230,
            calcium_mg: 26,
            iron_mg: 2.2,
            folate_mcg: 63,
          }),
        },
        {
          name: "Edamame",
          estimated_portion_g: 60,
          confidence: 0.8,
          glycemic_index: 18,
          food_group: "vegetable",
          nutrients: n({
            calories: 72,
            protein_g: 6.7,
            carbs_g: 5.3,
            fat_g: 3.1,
            fiber_g: 3.1,
            sugar_g: 1.3,
            saturated_fat_g: 0.4,
            sodium_mg: 4,
            potassium_mg: 260,
            phosphorus_mg: 100,
            calcium_mg: 38,
            iron_mg: 1.4,
            vitamin_c_mg: 4,
            folate_mcg: 187,
          }),
        },
        {
          name: "Spinach & cucumber",
          estimated_portion_g: 80,
          confidence: 0.75,
          glycemic_index: 15,
          food_group: "vegetable",
          nutrients: n({
            calories: 16,
            protein_g: 1.6,
            carbs_g: 2.6,
            fiber_g: 1.3,
            sugar_g: 1.1,
            sodium_mg: 40,
            potassium_mg: 330,
            phosphorus_mg: 35,
            calcium_mg: 55,
            iron_mg: 1.5,
            vitamin_c_mg: 16,
            folate_mcg: 110,
          }),
        },
        {
          name: "Sesame-soy dressing",
          estimated_portion_g: 15,
          confidence: 0.55,
          glycemic_index: null,
          food_group: "fat",
          nutrients: n({
            calories: 70,
            protein_g: 0.6,
            carbs_g: 1.5,
            fat_g: 7,
            sugar_g: 1,
            saturated_fat_g: 1,
            sodium_mg: 420,
            potassium_mg: 30,
            phosphorus_mg: 15,
          }),
        },
      ],
    },
  },
  {
    id: "pasta",
    title: "Creamy carbonara",
    image: "/demo/carbonara.svg",
    analysis: {
      meal_name: "Spaghetti carbonara with garlic bread",
      overall_confidence: 0.8,
      notes: "Restaurant-style portion; cream and butter content may be higher than shown.",
      swap_suggestions: [],
      items: [
        {
          name: "Spaghetti carbonara",
          estimated_portion_g: 350,
          confidence: 0.85,
          glycemic_index: 50,
          food_group: "mixed",
          nutrients: n({
            calories: 720,
            protein_g: 30,
            carbs_g: 80,
            fat_g: 30,
            fiber_g: 3.5,
            sugar_g: 3,
            saturated_fat_g: 13,
            sodium_mg: 1150,
            potassium_mg: 380,
            phosphorus_mg: 380,
            cholesterol_mg: 210,
            calcium_mg: 220,
            iron_mg: 2.8,
            folate_mcg: 120,
          }),
        },
        {
          name: "Garlic bread",
          estimated_portion_g: 60,
          confidence: 0.8,
          glycemic_index: 70,
          food_group: "grain",
          nutrients: n({
            calories: 210,
            protein_g: 5,
            carbs_g: 25,
            fat_g: 10,
            fiber_g: 1.2,
            sugar_g: 2,
            saturated_fat_g: 5,
            sodium_mg: 330,
            potassium_mg: 70,
            phosphorus_mg: 60,
            cholesterol_mg: 20,
            calcium_mg: 40,
            iron_mg: 1.6,
            folate_mcg: 60,
          }),
        },
      ],
    },
  },
  {
    id: "avocado-toast",
    title: "Avocado toast & eggs",
    image: "/demo/avocado-toast.svg",
    analysis: {
      meal_name: "Avocado sourdough toast with poached eggs",
      overall_confidence: 0.88,
      notes: "Assumes two medium eggs and half an avocado.",
      swap_suggestions: [],
      items: [
        {
          name: "Sourdough toast",
          estimated_portion_g: 70,
          confidence: 0.9,
          glycemic_index: 54,
          food_group: "grain",
          nutrients: n({
            calories: 185,
            protein_g: 7.5,
            carbs_g: 36,
            fat_g: 1.2,
            fiber_g: 2,
            sugar_g: 1.5,
            saturated_fat_g: 0.3,
            sodium_mg: 420,
            potassium_mg: 80,
            phosphorus_mg: 70,
            calcium_mg: 35,
            iron_mg: 2.3,
            folate_mcg: 90,
          }),
        },
        {
          name: "Avocado",
          estimated_portion_g: 75,
          confidence: 0.85,
          glycemic_index: 15,
          food_group: "fat",
          nutrients: n({
            calories: 120,
            protein_g: 1.5,
            carbs_g: 6.4,
            fat_g: 11,
            fiber_g: 5,
            sugar_g: 0.5,
            saturated_fat_g: 1.6,
            sodium_mg: 5,
            potassium_mg: 365,
            phosphorus_mg: 40,
            calcium_mg: 9,
            iron_mg: 0.4,
            vitamin_c_mg: 7.5,
            folate_mcg: 60,
          }),
        },
        {
          name: "Poached eggs",
          estimated_portion_g: 100,
          confidence: 0.9,
          glycemic_index: null,
          food_group: "protein",
          nutrients: n({
            calories: 143,
            protein_g: 12.6,
            carbs_g: 0.7,
            fat_g: 9.5,
            sugar_g: 0.4,
            saturated_fat_g: 3.1,
            sodium_mg: 140,
            potassium_mg: 138,
            phosphorus_mg: 198,
            cholesterol_mg: 372,
            calcium_mg: 56,
            iron_mg: 1.8,
            folate_mcg: 47,
          }),
        },
        {
          name: "Cherry tomatoes",
          estimated_portion_g: 60,
          confidence: 0.8,
          glycemic_index: 15,
          food_group: "vegetable",
          nutrients: n({
            calories: 11,
            protein_g: 0.5,
            carbs_g: 2.3,
            fiber_g: 0.7,
            sugar_g: 1.6,
            sodium_mg: 3,
            potassium_mg: 142,
            phosphorus_mg: 14,
            calcium_mg: 6,
            vitamin_c_mg: 8,
            folate_mcg: 9,
          }),
        },
      ],
    },
  },
  {
    id: "burger",
    title: "Burger, fries & cola",
    image: "/demo/burger.svg",
    analysis: {
      meal_name: "Cheeseburger with fries and cola",
      overall_confidence: 0.84,
      notes: "Fast-food sizes assumed (medium fries, 400 ml cola).",
      swap_suggestions: [],
      items: [
        {
          name: "Cheeseburger",
          estimated_portion_g: 220,
          confidence: 0.85,
          glycemic_index: 66,
          food_group: "mixed",
          nutrients: n({
            calories: 560,
            protein_g: 30,
            carbs_g: 42,
            fat_g: 30,
            fiber_g: 2.5,
            sugar_g: 9,
            saturated_fat_g: 13,
            sodium_mg: 1080,
            potassium_mg: 450,
            phosphorus_mg: 380,
            cholesterol_mg: 95,
            calcium_mg: 250,
            iron_mg: 4.5,
            vitamin_c_mg: 2,
            folate_mcg: 70,
          }),
        },
        {
          name: "French fries",
          estimated_portion_g: 115,
          confidence: 0.85,
          glycemic_index: 75,
          food_group: "vegetable",
          nutrients: n({
            calories: 360,
            protein_g: 4,
            carbs_g: 47,
            fat_g: 17,
            fiber_g: 4.3,
            sugar_g: 0.3,
            saturated_fat_g: 2.5,
            sodium_mg: 260,
            potassium_mg: 690,
            phosphorus_mg: 140,
            calcium_mg: 20,
            iron_mg: 0.9,
            vitamin_c_mg: 5,
            folate_mcg: 40,
          }),
        },
        {
          name: "Cola",
          estimated_portion_g: 400,
          confidence: 0.8,
          glycemic_index: 63,
          food_group: "beverage",
          nutrients: n({
            calories: 168,
            carbs_g: 42,
            sugar_g: 42,
            sodium_mg: 16,
            potassium_mg: 8,
            phosphorus_mg: 44,
            calcium_mg: 8,
          }),
        },
      ],
    },
  },
];

/** Demo-mode chat answers, matched by keyword. */
export const DEMO_CHAT_REPLIES: readonly { match: RegExp; reply: string }[] = [
  {
    match: /snack|hungry|evening|dinner/i,
    reply:
      "Based on today's log you still have room for a balanced dinner. Aim for about **25–35 g protein** with plenty of vegetables. A few ideas:\n\n- Greek yogurt with berries and a few walnuts (~220 kcal, 18 g protein)\n- Lentil & vegetable soup with a slice of rye (~350 kcal, 18 g protein, 12 g fiber)\n- Grilled chicken, roasted veg and ½ cup brown rice (~480 kcal)\n\n*Demo mode: add an API key in Settings for answers grounded in your real log.*",
  },
  {
    match: /sodium|salt|blood pressure/i,
    reply:
      "Most sodium hides in bread, sauces, cheese and processed meats rather than the salt shaker. To trim it:\n\n- Swap soy sauce for a low-sodium version, or use citrus and herbs instead\n- Choose fresh rather than cured meats\n- Rinse canned beans (cuts sodium ~40%)\n\nFor hypertension, a DASH-style target is **≤1,500 mg/day**.\n\n*Demo mode response.*",
  },
  {
    match: /protein/i,
    reply:
      "Spreading protein across meals (roughly **25–40 g each**) works better for fullness and muscle than one big serving. Easy wins: eggs or Greek yogurt at breakfast, legumes or fish at lunch, and a palm-sized portion of lean protein at dinner.\n\n*Demo mode response.*",
  },
];

export const DEMO_CHAT_FALLBACK =
  "I'm running in **demo mode**, so I can only give canned answers. Try asking about snacks, protein or sodium. Add your own API key in **Settings** for answers grounded in your log and profile.\n\n*NutriVision gives estimates only. It is not medical advice.*";

const DEMO_DAYS = [
  `### Breakfast: Overnight oats with berries (~380 kcal, 18 g protein)
- 50 g rolled oats, 150 g Greek yogurt, 80 g mixed berries, 1 tbsp chia seeds
### Lunch: Chickpea & quinoa salad (~520 kcal, 22 g protein)
- 120 g cooked quinoa, 100 g chickpeas, cucumber, tomato, lemon-olive oil dressing
### Dinner: Baked salmon, roasted veg & brown rice (~610 kcal, 38 g protein)
- 130 g salmon fillet, 200 g broccoli & peppers, 120 g cooked brown rice
**Day total:** ~1,510 kcal · P 78 · C 170 · F 52`,
  `### Breakfast: Spinach & feta omelet with rye toast (~410 kcal, 26 g protein)
- 2 eggs, 40 g spinach, 25 g feta, 1 slice rye bread
### Lunch: Lentil soup with a wholegrain roll (~480 kcal, 24 g protein)
- 300 ml homemade lentil & vegetable soup, 1 small roll
### Dinner: Chicken stir-fry with soba (~590 kcal, 40 g protein)
- 120 g chicken breast, 200 g mixed veg, 70 g dry soba, low-sodium soy sauce
**Day total:** ~1,480 kcal · P 90 · C 165 · F 45`,
  `### Breakfast: Greek yogurt parfait with walnuts (~390 kcal, 24 g protein)
- 200 g Greek yogurt, 30 g rolled oats, 1 pear, 15 g walnuts, cinnamon
### Lunch: Turkey & hummus wholegrain wrap (~500 kcal, 32 g protein)
- 1 wholegrain wrap, 80 g sliced turkey breast, 40 g hummus, spinach, grated carrot
### Dinner: Bean chili with brown rice (~580 kcal, 26 g protein)
- 150 g kidney beans, 100 g chopped tomatoes, peppers, 120 g cooked brown rice
**Day total:** ~1,470 kcal · P 82 · C 180 · F 40`,
  `### Breakfast: Peanut butter banana toast (~420 kcal, 16 g protein)
- 2 slices wholegrain toast, 1 tbsp peanut butter, 1 small banana
### Lunch: Tuna, white bean & tomato salad (~470 kcal, 34 g protein)
- 1 can tuna in water, 120 g cannellini beans, tomatoes, red onion, olive oil
### Dinner: Tofu & vegetable curry with basmati rice (~600 kcal, 28 g protein)
- 150 g firm tofu, 200 g mixed veg, light coconut milk, 120 g cooked basmati rice
**Day total:** ~1,490 kcal · P 78 · C 175 · F 50`,
] as const;

const DEMO_SHOPPING = `## Shopping list
### Produce
- Mixed berries: 160 g
- Cucumber: 1
- Tomatoes: 4
- Broccoli & peppers: 600 g
- Spinach: 1 bag
- Lemon: 1
- Bananas & pears: 2 each
### Protein
- Salmon fillet: 130 g
- Chicken breast: 120 g
- Eggs: 6
- Chickpeas, kidney & cannellini beans (canned): 1 can each
- Red lentils: 200 g
- Firm tofu: 1 block
### Dairy
- Greek yogurt: 1 kg
- Feta: 100 g
### Grains
- Rolled oats: 500 g
- Quinoa: 250 g
- Brown & basmati rice: 500 g each
- Rye & wholegrain bread: 1 loaf each
- Soba noodles: 1 pack
### Pantry
- Chia seeds
- Extra-virgin olive oil
- Low-sodium soy sauce
- Peanut butter, hummus`;

const DEMO_NOTES = `## Notes
- This is a **demo plan**. Add an API key in Settings to generate plans tailored to your profile.
- Batch-cook grains on day 1 to save time.
- Estimates only. Consult a registered dietitian for medical nutrition therapy.`;

/** Canned demo plan with exactly `days` days (the sample days repeat after day 4). */
export function buildDemoPlan(days: number): string {
  const n = Math.min(7, Math.max(1, Math.round(days)));
  const dayBlocks = Array.from(
    { length: n },
    (_, i) => `## Day ${i + 1}\n${DEMO_DAYS[i % DEMO_DAYS.length] ?? ""}`,
  );
  return [...dayBlocks, DEMO_SHOPPING, DEMO_NOTES].join("\n\n");
}

export const DEMO_PLAN = buildDemoPlan(2);
