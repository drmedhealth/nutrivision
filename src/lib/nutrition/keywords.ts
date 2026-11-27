import type { Allergen, DietStyle } from "@/lib/schemas";

/**
 * Keyword heuristics for matching free-text food names. They are intentionally
 * conservative: a match produces a warning for the user to double-check, never
 * a guarantee that a food is safe.
 */
export const ALLERGEN_KEYWORDS: Record<Allergen, readonly string[]> = {
  peanut: ["peanut", "satay", "groundnut"],
  tree_nut: [
    "almond",
    "cashew",
    "walnut",
    "pecan",
    "pistachio",
    "hazelnut",
    "macadamia",
    "pesto",
    "praline",
  ],
  dairy: [
    "milk",
    "cheese",
    "yogurt",
    "yoghurt",
    "butter",
    "cream",
    "paneer",
    "ghee",
    "whey",
    "latte",
    "ice cream",
  ],
  egg: ["egg", "omelette", "omelet", "mayonnaise", "mayo", "frittata", "meringue"],
  gluten: [
    "bread",
    "wheat",
    "pasta",
    "noodle",
    "naan",
    "roti",
    "chapati",
    "bun",
    "toast",
    "croissant",
    "couscous",
    "barley",
    "rye",
    "pizza",
    "tortilla",
    "bagel",
    "cake",
    "cookie",
    "pastry",
    "seitan",
  ],
  soy: ["soy", "tofu", "edamame", "tempeh", "miso"],
  fish: [
    "salmon",
    "tuna",
    "cod",
    "fish",
    "sardine",
    "anchovy",
    "mackerel",
    "trout",
    "tilapia",
    "sushi",
  ],
  shellfish: [
    "shrimp",
    "prawn",
    "crab",
    "lobster",
    "mussel",
    "oyster",
    "clam",
    "scallop",
    "squid",
    "calamari",
  ],
  sesame: ["sesame", "tahini", "hummus"],
};

const MEAT = [
  "hamburger",
  "cheeseburger",
  "chicken",
  "beef",
  "pork",
  "lamb",
  "mutton",
  "bacon",
  "ham",
  "sausage",
  "steak",
  "turkey",
  "duck",
  "salami",
  "pepperoni",
  "veal",
  "goat",
];
const SEAFOOD = [...ALLERGEN_KEYWORDS.fish, ...ALLERGEN_KEYWORDS.shellfish];
const ANIMAL_PRODUCTS = [...ALLERGEN_KEYWORDS.dairy, ...ALLERGEN_KEYWORDS.egg, "honey", "gelatin"];
const PORK = ["pork", "bacon", "ham", "prosciutto", "pepperoni", "salami", "chorizo", "lard"];
const ALCOHOL = [
  "wine",
  "beer",
  "vodka",
  "rum",
  "whisky",
  "whiskey",
  "cocktail",
  "sake",
  "liqueur",
];

export const DIET_CONFLICTS: Partial<Record<DietStyle, readonly string[]>> = {
  vegetarian: [...MEAT, ...SEAFOOD],
  vegan: [...MEAT, ...SEAFOOD, ...ANIMAL_PRODUCTS],
  pescatarian: MEAT,
  halal: [...PORK, ...ALCOHOL],
  kosher: [...PORK, ...ALLERGEN_KEYWORDS.shellfish],
  gluten_free: ALLERGEN_KEYWORDS.gluten,
};

export const PREGNANCY_CAUTION: readonly { words: readonly string[]; why: string }[] = [
  {
    words: ["sushi", "sashimi", "raw fish", "ceviche", "poke", "raw oyster"],
    why: "raw fish carries a listeria/parasite risk in pregnancy",
  },
  {
    words: ["smoked salmon", "lox", "gravlax", "deli meat", "cold cut", "luncheon meat"],
    why: "refrigerated smoked fish and deli meats carry a listeria risk unless heated until steaming",
  },
  {
    words: [
      "raw milk",
      "raw sprout",
      "alfalfa sprout",
      "unpasteurised juice",
      "unpasteurized juice",
    ],
    why: "raw milk, raw sprouts and unpasteurised juice carry a food-poisoning risk",
  },
  {
    words: [
      "swordfish",
      "king mackerel",
      "shark",
      "marlin",
      "bigeye tuna",
      "tilefish",
      "orange roughy",
    ],
    why: "high-mercury fish should be avoided in pregnancy",
  },
  {
    words: ["brie", "camembert", "blue cheese", "unpasteurised", "unpasteurized", "queso fresco"],
    why: "soft or unpasteurised cheeses carry a listeria risk",
  },
  { words: ["liver", "pâté", "pate"], why: "liver is very high in preformed vitamin A" },
  {
    words: ["rare steak", "tartare", "carpaccio", "runny egg", "raw egg"],
    why: "undercooked meat or eggs carry an infection risk",
  },
  { words: ALCOHOL, why: "no amount of alcohol is known to be safe in pregnancy" },
];

/** Name-based swaps that make sense regardless of the exact portion. */
export const NAME_SWAPS: readonly {
  words: readonly string[];
  to: string;
  why: string;
  tags: readonly string[];
}[] = [
  {
    words: ["white rice", "fried rice"],
    to: "brown rice, quinoa or half cauliflower rice",
    why: "more fibre and a lower glycaemic load",
    tags: ["glycemic"],
  },
  {
    words: ["white bread", "baguette", "bagel", "naan"],
    to: "wholegrain or sourdough rye bread",
    why: "slower-digesting carbs and more fibre",
    tags: ["glycemic"],
  },
  {
    words: ["fries", "chips", "hash brown"],
    to: "oven-roasted potato wedges or a side salad",
    why: "less oil and a lower energy density",
    tags: ["fat", "calorie"],
  },
  {
    words: ["soda", "cola", "juice", "sweet tea", "lemonade"],
    to: "sparkling water with citrus",
    why: "removes liquid sugar",
    tags: ["sugar", "glycemic"],
  },
  {
    words: ["bacon", "sausage", "salami", "ham", "pepperoni"],
    to: "grilled chicken, eggs or legumes",
    why: "lower sodium and saturated fat",
    tags: ["sodium", "satfat"],
  },
  {
    words: ["soy sauce", "ramen", "instant noodle", "miso soup"],
    to: "low-sodium soy sauce or a broth made from scratch",
    why: "cuts sodium substantially",
    tags: ["sodium"],
  },
  {
    words: ["cream sauce", "alfredo", "carbonara"],
    to: "tomato- or yogurt-based sauce",
    why: "less saturated fat",
    tags: ["satfat"],
  },
  {
    words: ["banana", "orange", "potato", "avocado", "tomato sauce"],
    to: "apple, berries, grapes or white rice in moderate portions",
    why: "lower potassium choices for CKD",
    tags: ["potassium"],
  },
  {
    words: ["cola", "processed cheese", "deli meat", "dark soda"],
    to: "fresh meat and natural cheese in small portions",
    why: "avoids phosphate additives (highly absorbed)",
    tags: ["phosphorus"],
  },
  {
    words: ["pastry", "croissant", "donut", "doughnut", "cake", "cookie"],
    to: "Greek yogurt with berries and nuts",
    why: "more protein, less sugar and saturated fat",
    tags: ["sugar", "satfat", "glycemic"],
  },
];

/**
 * Compound food names where a keyword appears but the food does not contain
 * it (e.g. "egg" in "eggplant", "ham" in "hamburger"). Matching is otherwise
 * prefix-based on purpose ("cheese" catches "cheesecake") so allergen checks
 * err on the side of warning.
 */
const FALSE_FRIENDS: Readonly<Record<string, readonly string[]>> = {
  egg: ["eggplant"],
  butter: [
    "butternut",
    "butter bean",
    "peanut butter",
    "almond butter",
    "cashew butter",
    "nut butter",
    "seed butter",
    "cocoa butter",
    "shea butter",
    "apple butter",
  ],
  milk: ["coconut milk", "almond milk", "oat milk", "soy milk", "rice milk", "cashew milk"],
  cream: ["coconut cream", "cream of tartar"],
  ham: ["hamburger", "hammour"],
  rum: ["rump"],
  wine: ["wine vinegar"],
  cod: ["coddled"],
};

export function matches(name: string, words: readonly string[]): string | undefined {
  const n = name.toLowerCase();
  return words.find((w) => {
    let haystack = n;
    for (const ff of FALSE_FRIENDS[w] ?? []) haystack = haystack.split(ff).join(" ");
    return new RegExp(`(^|[^a-z])${escapeRegExp(w)}`, "i").test(haystack);
  });
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
