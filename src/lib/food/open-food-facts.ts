/**
 * Open Food Facts client (https://world.openfoodfacts.org, data under ODbL).
 *
 * Only the barcode or the search text is sent; nothing about the user. Calls
 * go directly from the browser (OFF allows CORS) and are allowed by the CSP
 * `connect-src` in render.yaml.
 */
import { z } from "zod";
import { NUTRIENT_KEYS, type Nutrients } from "@/lib/schemas";
import { emptyNutrients } from "@/lib/nutrition/totals";

export const OFF_ORIGIN = "https://world.openfoodfacts.org";
const FIELDS = [
  "code",
  "product_name",
  "product_name_en",
  "generic_name",
  "brands",
  "nutriments",
  "serving_quantity",
  "serving_size",
].join(",");

const numeric = z.union([z.number(), z.string()]).optional();

const OffProductSchema = z.object({
  code: z.string().optional(),
  product_name: z.string().optional(),
  product_name_en: z.string().optional(),
  generic_name: z.string().optional(),
  brands: z.string().optional(),
  nutriments: z.record(z.string(), z.unknown()).optional(),
  serving_quantity: numeric.nullable(),
  serving_size: z.string().optional().nullable(),
});
type OffProduct = z.infer<typeof OffProductSchema>;

export interface FoodCandidate {
  code: string;
  name: string;
  brand: string;
  /** Nutrients per 100 g (or 100 ml, treated as grams). */
  per100g: Nutrients;
  /** Grams in one labelled serving, when known. */
  servingG: number | null;
  servingLabel: string | null;
  /** False when the product lists no usable nutrition facts. */
  hasNutrition: boolean;
}

/** OFF nutriment key and the factor that converts its unit (g / kcal) to ours. */
const MAP: Record<keyof Nutrients, { keys: string[]; factor: number }> = {
  calories: { keys: ["energy-kcal"], factor: 1 },
  protein_g: { keys: ["proteins"], factor: 1 },
  carbs_g: { keys: ["carbohydrates"], factor: 1 },
  fat_g: { keys: ["fat"], factor: 1 },
  fiber_g: { keys: ["fiber"], factor: 1 },
  sugar_g: { keys: ["sugars"], factor: 1 },
  saturated_fat_g: { keys: ["saturated-fat"], factor: 1 },
  sodium_mg: { keys: ["sodium"], factor: 1000 },
  potassium_mg: { keys: ["potassium"], factor: 1000 },
  phosphorus_mg: { keys: ["phosphorus"], factor: 1000 },
  cholesterol_mg: { keys: ["cholesterol"], factor: 1000 },
  calcium_mg: { keys: ["calcium"], factor: 1000 },
  iron_mg: { keys: ["iron"], factor: 1000 },
  vitamin_c_mg: { keys: ["vitamin-c"], factor: 1000 },
  folate_mcg: { keys: ["folates", "vitamin-b9"], factor: 1_000_000 },
};

function num(v: unknown): number | null {
  const n = typeof v === "string" ? Number.parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function read(
  nutriments: Record<string, unknown>,
  key: keyof Nutrients,
  suffix: "_100g" | "_serving",
): number | null {
  const { keys, factor } = MAP[key];
  for (const k of keys) {
    const v = num(nutriments[`${k}${suffix}`]);
    if (v !== null) return v * factor;
  }
  if (key === "calories") {
    const kj = num(nutriments[`energy-kj${suffix}`]) ?? num(nutriments[`energy${suffix}`]);
    if (kj !== null) return kj / 4.184;
  }
  if (key === "sodium_mg") {
    const salt = num(nutriments[`salt${suffix}`]);
    if (salt !== null) return salt * 400; // 1 g salt ≈ 400 mg sodium
  }
  return null;
}

/** Map an OFF product into a per-100 g candidate. Pure; exported for tests. */
export function mapProduct(raw: unknown, fallbackCode = ""): FoodCandidate | null {
  const parsed = OffProductSchema.safeParse(raw);
  if (!parsed.success) return null;
  const p: OffProduct = parsed.data;
  const name = (p.product_name || p.product_name_en || p.generic_name || "").trim();
  if (!name) return null;
  const nutriments = p.nutriments ?? {};
  const servingG = num(p.serving_quantity);

  const per100g = emptyNutrients();
  let found = 0;
  for (const key of NUTRIENT_KEYS) {
    let v = read(nutriments, key, "_100g");
    if (v === null && servingG) {
      const perServing = read(nutriments, key, "_serving");
      if (perServing !== null) v = (perServing * 100) / servingG;
    }
    if (v !== null) {
      per100g[key] = Math.round(v * 100) / 100;
      found++;
    }
  }
  return {
    code: p.code ?? fallbackCode,
    name: name.slice(0, 80),
    brand: (p.brands ?? "").split(",")[0]?.trim() ?? "",
    per100g,
    servingG: servingG && servingG <= 5000 ? servingG : null,
    servingLabel: p.serving_size?.trim() || null,
    hasNutrition: found > 0,
  };
}

/** EAN-8, UPC-A, EAN-13 or GTIN-14. */
export function normalizeBarcode(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "");
  return /^\d{8,14}$/.test(digits) ? digits : null;
}

const ProductResponseSchema = z.object({
  status: z.union([z.number(), z.string()]).optional(),
  product: z.unknown().optional(),
});
const SearchResponseSchema = z.object({ products: z.array(z.unknown()).default([]) });

async function getJSON(url: string, signal?: AbortSignal): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new Error("Couldn't reach Open Food Facts. Check your connection.");
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts returned an error (${res.status}).`);
  return res.json();
}

/** Look up one product by barcode. Resolves to null when it isn't in the database. */
export async function fetchProduct(
  code: string,
  signal?: AbortSignal,
): Promise<FoodCandidate | null> {
  const barcode = normalizeBarcode(code);
  if (!barcode) throw new Error("That doesn't look like a barcode (8–14 digits).");
  const body = await getJSON(
    `${OFF_ORIGIN}/api/v2/product/${barcode}.json?fields=${FIELDS}`,
    signal,
  );
  const parsed = ProductResponseSchema.safeParse(body);
  if (!parsed.success || Number(parsed.data.status) !== 1) return null;
  return mapProduct(parsed.data.product, barcode);
}

const searchCache = new Map<string, FoodCandidate[]>();
const CACHE_LIMIT = 50;

/** Free-text product search (cached per query for this session). */
export async function searchFoods(query: string, signal?: AbortSignal): Promise<FoodCandidate[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hit = searchCache.get(q);
  if (hit) return hit;
  const params = new URLSearchParams({
    search_terms: q,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: "20",
    fields: FIELDS,
  });
  const body = await getJSON(`${OFF_ORIGIN}/cgi/search.pl?${params.toString()}`, signal);
  const parsed = SearchResponseSchema.safeParse(body);
  const results = parsed.success
    ? parsed.data.products.flatMap((p) => {
        const c = mapProduct(p);
        return c && c.hasNutrition ? [c] : [];
      })
    : [];
  if (searchCache.size >= CACHE_LIMIT) {
    const oldest = searchCache.keys().next().value;
    if (oldest !== undefined) searchCache.delete(oldest);
  }
  searchCache.set(q, results);
  return results;
}

/** Test-only. */
export function __clearSearchCache() {
  searchCache.clear();
}
