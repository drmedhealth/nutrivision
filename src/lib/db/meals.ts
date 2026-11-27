import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { MealSchema, type Meal } from "@/lib/schemas";

interface NutriVisionDB extends DBSchema {
  meals: {
    key: string;
    value: Meal;
    indexes: { "by-day": string; "by-created": string };
  };
}

const DB_NAME = "nutrivision";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<NutriVisionDB>> | null = null;

function db() {
  dbPromise ??= openDB<NutriVisionDB>(DB_NAME, DB_VERSION, {
    upgrade(database) {
      const store = database.createObjectStore("meals", { keyPath: "id" });
      store.createIndex("by-day", "day");
      store.createIndex("by-created", "createdAt");
    },
  });
  return dbPromise;
}

/** Drop rows that no longer match the schema instead of crashing the UI. */
function valid(rows: unknown[]): Meal[] {
  return rows.flatMap((r) => {
    const parsed = MealSchema.safeParse(r);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function putMeal(meal: Meal): Promise<void> {
  await (await db()).put("meals", MealSchema.parse(meal));
}

export async function deleteMeal(id: string): Promise<void> {
  await (await db()).delete("meals", id);
}

export async function getMealsForDays(days: readonly string[]): Promise<Meal[]> {
  if (days.length === 0) return [];
  const sorted = [...days].sort();
  const first = sorted[0] ?? "";
  const last = sorted[sorted.length - 1] ?? "";
  const rows = await (
    await db()
  ).getAllFromIndex("meals", "by-day", IDBKeyRange.bound(first, last));
  const wanted = new Set(days);
  return valid(rows)
    .filter((m) => wanted.has(m.day))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getAllMeals(): Promise<Meal[]> {
  return valid(await (await db()).getAllFromIndex("meals", "by-created"));
}

export async function clearMeals(): Promise<void> {
  await (await db()).clear("meals");
}
