import { MealSchema, type Meal } from "@/lib/schemas";
import { db, validRows } from "./core";

export async function putMeal(meal: Meal): Promise<void> {
  await (await db()).put("meals", MealSchema.parse(meal));
}

export async function putMeals(meals: readonly Meal[]): Promise<void> {
  const tx = (await db()).transaction("meals", "readwrite");
  await Promise.all([...meals.map((m) => tx.store.put(MealSchema.parse(m))), tx.done]);
}

export async function deleteMeal(id: string): Promise<void> {
  await (await db()).delete("meals", id);
}

/** Meals whose day key is within [first, last] (inclusive), oldest first. */
export async function getMealsInRange(first: string, last: string): Promise<Meal[]> {
  const rows = await (
    await db()
  ).getAllFromIndex("meals", "by-day", IDBKeyRange.bound(first, last));
  return validRows(rows, MealSchema).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getMealsForDays(days: readonly string[]): Promise<Meal[]> {
  if (days.length === 0) return [];
  const sorted = [...days].sort();
  const wanted = new Set(days);
  const rows = await getMealsInRange(sorted[0] ?? "", sorted[sorted.length - 1] ?? "");
  return rows.filter((m) => wanted.has(m.day));
}

/** Every distinct day that has at least one meal (for the calendar). */
export async function getLoggedDays(): Promise<string[]> {
  const out = new Set<string>();
  let cursor = await (await db()).transaction("meals").store.index("by-day").openKeyCursor();
  while (cursor) {
    out.add(cursor.key);
    cursor = await cursor.continue();
  }
  return [...out].sort();
}

export async function getAllMeals(): Promise<Meal[]> {
  return validRows(await (await db()).getAllFromIndex("meals", "by-created"), MealSchema);
}

export async function clearMeals(): Promise<void> {
  await (await db()).clear("meals");
}
