import type {
  DailyTargets,
  FoodItem,
  MealGrade,
  MealScore,
  Profile,
  ScoreReason,
  SwapSuggestion,
} from "@/lib/schemas";
import {
  ALLERGEN_KEYWORDS,
  DIET_CONFLICTS,
  NAME_SWAPS,
  PREGNANCY_CAUTION,
  matches,
} from "./keywords";
import { glycemicLoad, itemNutrients, sumItems } from "./totals";

/**
 * Deterministic, explainable meal score (0–100).
 *
 * Starts from a neutral baseline, then each rule adds or subtracts points and
 * records a human-readable reason. Thresholds are per-meal (≈ one third of the
 * daily limit) and are drawn from common dietary guidance (DASH, ADA, KDOQI,
 * WHO sugar guidance). They are heuristics, not clinical judgements.
 */

const BASELINE = 70;
const MEALS_PER_DAY = 3;

type Rule = (ctx: RuleContext) => void;

interface RuleContext {
  items: readonly FoodItem[];
  profile: Profile;
  targets: DailyTargets;
  total: ReturnType<typeof sumItems>;
  gl: number;
  add: (points: number, reason: ScoreReason) => void;
  swap: (s: SwapSuggestion) => void;
  swapTags: Set<string>;
}

const generalRules: Rule = ({ total, targets, add, swapTags }) => {
  const perMeal = targets.calories / MEALS_PER_DAY;
  const kcal = total.calories;

  if (kcal > 0) {
    const proteinDensity = (total.protein_g * 4) / kcal;
    if (proteinDensity >= 0.25) {
      add(6, { tone: "positive", text: "High in protein for its calories.", source: "general" });
    } else if (proteinDensity < 0.1 && kcal > 250) {
      add(-5, {
        tone: "negative",
        text: "Low in protein; it may not keep you full for long.",
        source: "general",
      });
    }
  }

  if (total.fiber_g >= 8) {
    add(8, {
      tone: "positive",
      text: `Good fibre (${Math.round(total.fiber_g)} g).`,
      source: "general",
    });
  } else if (total.fiber_g < 3 && kcal > 300) {
    add(-4, {
      tone: "negative",
      text: "Very little fibre. Add vegetables, legumes or whole grains.",
      source: "general",
    });
  }

  if (total.sugar_g > targets.sugar_g_max / 2) {
    add(-8, {
      tone: "negative",
      text: `High in sugar (${Math.round(total.sugar_g)} g).`,
      source: "general",
    });
    swapTags.add("sugar");
  }

  if (total.saturated_fat_g > targets.saturated_fat_g_max / 2) {
    add(-6, {
      tone: "negative",
      text: `Saturated fat is high (${Math.round(total.saturated_fat_g)} g).`,
      source: "general",
    });
    swapTags.add("satfat");
  }

  if (kcal > perMeal * 1.5) {
    add(-8, {
      tone: "negative",
      text: `About ${Math.round(kcal)} kcal is well above your per-meal budget (~${Math.round(perMeal)} kcal).`,
      source: "general",
    });
    swapTags.add("calorie");
  }
};

const goalRules: Rule = ({ profile, total, targets, add, swapTags }) => {
  const perMeal = targets.calories / MEALS_PER_DAY;
  if (profile.goal === "lose" && total.calories > perMeal * 1.15) {
    add(-5, {
      tone: "negative",
      text: "Larger than your weight-loss budget allows.",
      source: "goal",
    });
    swapTags.add("calorie");
  }
  if ((profile.goal === "muscle" || profile.goal === "gain") && total.protein_g >= 30) {
    add(5, {
      tone: "positive",
      text: "30 g+ protein supports muscle protein synthesis.",
      source: "goal",
    });
  } else if (profile.goal === "muscle" && total.protein_g < 20) {
    add(-4, {
      tone: "negative",
      text: "Aim for 25–40 g protein per meal to build muscle.",
      source: "goal",
    });
  }
};

const glycemicRule =
  (condition: "type2_diabetes" | "pcos"): Rule =>
  ({ profile, items, gl, total, add, swapTags }) => {
    if (!profile.conditions.includes(condition)) return;
    const label = condition === "pcos" ? "PCOS" : "diabetes";
    // Carbs from items without a GI estimate are invisible to the GL figure, so
    // never call such a meal "low GL" (that would be false reassurance).
    const unknownCarbs = items
      .filter((i) => i.glycemicIndex === null)
      .reduce((sum, i) => {
        const n = itemNutrients(i);
        return sum + Math.max(0, n.carbs_g - n.fiber_g);
      }, 0);
    if (gl < 20 && unknownCarbs >= 15) {
      add(-4, {
        tone: "info",
        text: `About ${Math.round(unknownCarbs)} g of carbs have no glycaemic-index estimate, so the glycaemic load may be higher than shown. Check portions of starchy or sweet items.`,
        source: condition,
      });
      swapTags.add("glycemic");
    } else if (gl >= 20) {
      add(-15, {
        tone: "negative",
        text: `High glycaemic load (GL ≈ ${gl}). It is likely to cause a sharp glucose rise. Pair carbs with protein, fat and fibre, or reduce the portion.`,
        source: condition,
      });
      swapTags.add("glycemic");
    } else if (gl >= 11) {
      add(-6, {
        tone: "info",
        text: `Moderate glycaemic load (GL ≈ ${gl}) for ${label}.`,
        source: condition,
      });
      swapTags.add("glycemic");
    } else {
      add(6, {
        tone: "positive",
        text: `Low glycaemic load (GL ≈ ${gl}), which is friendly for ${label}.`,
        source: condition,
      });
    }
    if (total.fiber_g >= 8) {
      add(3, { tone: "positive", text: "Fibre slows glucose absorption.", source: condition });
    }
    if (condition === "pcos" && total.protein_g >= 25) {
      add(3, {
        tone: "positive",
        text: "Protein-forward meals can help insulin sensitivity in PCOS.",
        source: condition,
      });
    }
  };

const hypertensionRule: Rule = ({ profile, total, add, swapTags }) => {
  if (!profile.conditions.includes("hypertension")) return;
  if (total.sodium_mg > 1000) {
    add(-15, {
      tone: "negative",
      text: `Very high sodium (${Math.round(total.sodium_mg)} mg), which is two-thirds of a 1,500 mg daily limit.`,
      source: "hypertension",
    });
    swapTags.add("sodium");
  } else if (total.sodium_mg > 600) {
    add(-7, {
      tone: "negative",
      text: `Sodium is above a per-meal target of ~500 mg (${Math.round(total.sodium_mg)} mg).`,
      source: "hypertension",
    });
    swapTags.add("sodium");
  } else {
    add(5, {
      tone: "positive",
      text: "Sodium is within a DASH-friendly range.",
      source: "hypertension",
    });
  }
  if (!profile.conditions.includes("ckd") && total.potassium_mg >= 900) {
    add(4, {
      tone: "positive",
      text: "Potassium-rich, which helps counter sodium.",
      source: "hypertension",
    });
  }
};

const ckdRule: Rule = ({ profile, targets, total, add, swapTags }) => {
  if (!profile.conditions.includes("ckd")) return;
  const kLimit = targets.potassium_mg / MEALS_PER_DAY;
  const pLimit = (targets.phosphorus_mg_max ?? 900) / MEALS_PER_DAY;
  if (total.potassium_mg > kLimit * 1.2) {
    add(-12, {
      tone: "negative",
      text: `Potassium ≈ ${Math.round(total.potassium_mg)} mg exceeds a CKD per-meal guide (~${Math.round(kLimit)} mg).`,
      source: "ckd",
    });
    swapTags.add("potassium");
  }
  if (total.phosphorus_mg > pLimit * 1.2) {
    add(-10, {
      tone: "negative",
      text: `Phosphorus ≈ ${Math.round(total.phosphorus_mg)} mg is high for CKD.`,
      source: "ckd",
    });
    swapTags.add("phosphorus");
  }
  if (total.sodium_mg > 700) {
    add(-6, { tone: "negative", text: "Sodium is high for kidney health.", source: "ckd" });
    swapTags.add("sodium");
  }
  if (total.protein_g > (targets.protein_g / MEALS_PER_DAY) * 1.4) {
    add(-5, {
      tone: "info",
      text: "Protein is above your CKD target for one meal.",
      source: "ckd",
    });
  }
  add(0, {
    tone: "info",
    text: "CKD needs vary by stage and dialysis. Confirm limits with a renal dietitian.",
    source: "ckd",
  });
};

const cholesterolRule: Rule = ({ profile, targets, total, add, swapTags }) => {
  if (!profile.conditions.includes("high_cholesterol")) return;
  if (total.saturated_fat_g > targets.saturated_fat_g_max / MEALS_PER_DAY) {
    add(-8, {
      tone: "negative",
      text: `Saturated fat (${Math.round(total.saturated_fat_g)} g) is above a heart-healthy per-meal amount.`,
      source: "high_cholesterol",
    });
    swapTags.add("satfat");
  }
  if (total.cholesterol_mg > 150) {
    add(-3, {
      tone: "info",
      text: "Dietary cholesterol is high. Saturated fat matters more, but keep an eye on it.",
      source: "high_cholesterol",
    });
  }
  if (total.fiber_g >= 6) {
    add(4, {
      tone: "positive",
      text: "Fibre helps lower LDL cholesterol.",
      source: "high_cholesterol",
    });
  }
};

const pregnancyRule: Rule = ({ profile, items, total, add }) => {
  if (!profile.conditions.includes("pregnancy")) return;
  for (const item of items) {
    for (const rule of PREGNANCY_CAUTION) {
      if (matches(item.name, rule.words)) {
        add(-20, { tone: "negative", text: `${item.name}: ${rule.why}.`, source: "pregnancy" });
        break;
      }
    }
  }
  if (total.folate_mcg >= 150)
    add(4, { tone: "positive", text: "Good folate source.", source: "pregnancy" });
  if (total.iron_mg >= 6)
    add(3, { tone: "positive", text: "Contributes useful iron.", source: "pregnancy" });
  if (total.calcium_mg >= 300)
    add(2, { tone: "positive", text: "Good calcium contribution.", source: "pregnancy" });
};

const allergyRule: Rule = ({ profile, items, add }) => {
  for (const allergen of profile.allergies) {
    for (const item of items) {
      const hit = matches(item.name, ALLERGEN_KEYWORDS[allergen]);
      if (hit) {
        add(-30, {
          tone: "negative",
          text: `Possible ${allergen.replace("_", " ")} allergen: “${item.name}”. Check the ingredients.`,
          source: "allergy",
        });
      }
    }
  }
};

const dietConflictRule: Rule = ({ profile, items, add }) => {
  const conflicts = DIET_CONFLICTS[profile.dietStyle];
  if (conflicts) {
    for (const item of items) {
      if (matches(item.name, conflicts)) {
        add(-15, {
          tone: "negative",
          text: `“${item.name}” may not fit a ${profile.dietStyle.replace("_", "-")} diet.`,
          source: "diet",
        });
      }
    }
  }
};

const ketoRule: Rule = ({ profile, total, add }) => {
  if (profile.dietStyle === "keto") {
    const net = total.carbs_g - total.fiber_g;
    if (net > 20) {
      add(-12, {
        tone: "negative",
        text: `${Math.round(net)} g net carbs may exceed a keto allowance.`,
        source: "diet",
      });
    } else {
      add(4, { tone: "positive", text: "Fits a keto carb budget.", source: "diet" });
    }
  }
};

const RULES: readonly Rule[] = [
  generalRules,
  goalRules,
  glycemicRule("type2_diabetes"),
  glycemicRule("pcos"),
  hypertensionRule,
  ckdRule,
  cholesterolRule,
  pregnancyRule,
  allergyRule,
  dietConflictRule,
  ketoRule,
];

/** Rules that flag safety issues regardless of calories. */
const SAFETY_RULES: readonly Rule[] = [pregnancyRule, allergyRule, dietConflictRule];

export function gradeFor(score: number): MealGrade {
  if (score >= 80) return "excellent";
  if (score >= 65) return "good";
  if (score >= 45) return "fair";
  return "poor";
}

/** Items that count: a 0 g portion contributes nothing and must not trigger rules. */
export function activeItems<T extends Pick<FoodItem, "portionG">>(items: readonly T[]): T[] {
  return items.filter((i) => i.portionG > 0);
}

export function scoreMeal(
  allItems: readonly FoodItem[],
  profile: Profile,
  targets: DailyTargets,
  aiSwaps: readonly SwapSuggestion[] = [],
): MealScore {
  let score = BASELINE;
  const reasons: ScoreReason[] = [];
  const swaps: SwapSuggestion[] = [];
  const swapTags = new Set<string>();
  const items = activeItems(allItems);
  const total = sumItems(items);

  const ctx: RuleContext = {
    items,
    profile,
    targets,
    total,
    gl: glycemicLoad(items),
    add: (points, reason) => {
      score += points;
      reasons.push(reason);
    },
    swap: (s) => swaps.push(s),
    swapTags,
  };

  if (items.length === 0) {
    return {
      score: 0,
      grade: "na",
      reasons: [
        { tone: "info", text: "Add at least one food item to score this meal.", source: "general" },
      ],
      swaps: [],
      glycemicLoad: 0,
    };
  }

  if (total.calories <= 0) {
    // Water, black coffee, plain tea: nothing to grade, but safety rules still apply.
    for (const rule of SAFETY_RULES) rule(ctx);
    return {
      score: 0,
      grade: "na",
      reasons: [
        {
          tone: "info",
          text: "No calories, so there is nothing to score (water, black coffee and plain tea are fine).",
          source: "general",
        },
        ...reasons,
      ],
      swaps: [],
      glycemicLoad: 0,
    };
  }

  for (const rule of RULES) rule(ctx);

  // Name-based swaps, filtered to the concerns this meal actually raised.
  for (const item of items) {
    for (const s of NAME_SWAPS) {
      if (s.tags.some((t) => swapTags.has(t)) && matches(item.name, s.words)) {
        swaps.push({ from: item.name, to: s.to, why: s.why });
      }
    }
  }
  for (const s of aiSwaps) swaps.push(s);

  const seen = new Set<string>();
  const uniqueSwaps = swaps.filter((s) => {
    const key = `${s.from.toLowerCase()}→${s.to.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const final = Math.round(Math.min(100, Math.max(0, score)));
  return {
    score: final,
    grade: gradeFor(final),
    reasons,
    swaps: uniqueSwaps.slice(0, 6),
    glycemicLoad: ctx.gl,
  };
}
