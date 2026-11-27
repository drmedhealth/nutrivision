import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Favorite, Meal, WaterDay, WeightEntry } from "@/lib/schemas";

export interface NutriVisionDB extends DBSchema {
  meals: {
    key: string;
    value: Meal;
    indexes: { "by-day": string; "by-created": string };
  };
  favorites: { key: string; value: Favorite };
  water: { key: string; value: WaterDay };
  weights: { key: string; value: WeightEntry; indexes: { "by-day": string } };
  /** Small singleton records (latest plan, chat history). Values are validated on read. */
  kv: { key: string; value: unknown };
}

export const DB_NAME = "nutrivision";
export const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<NutriVisionDB>> | null = null;

export function db(): Promise<IDBPDatabase<NutriVisionDB>> {
  dbPromise ??= openDB<NutriVisionDB>(DB_NAME, DB_VERSION, {
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        const meals = database.createObjectStore("meals", { keyPath: "id" });
        meals.createIndex("by-day", "day");
        meals.createIndex("by-created", "createdAt");
      }
      if (oldVersion < 2) {
        database.createObjectStore("favorites", { keyPath: "id" });
        database.createObjectStore("water", { keyPath: "day" });
        const weights = database.createObjectStore("weights", { keyPath: "id" });
        weights.createIndex("by-day", "day");
        database.createObjectStore("kv");
      }
    },
    blocking() {
      // Another tab wants a newer schema (or to delete the database): step aside.
      void dbPromise?.then((d) => d.close());
      dbPromise = null;
    },
  }).catch((err: unknown) => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

/** Close and forget the connection (used before deleting the database). */
export async function closeDb(): Promise<void> {
  const current = dbPromise;
  dbPromise = null;
  if (current) (await current.catch(() => null))?.close();
}

interface SafeParser<T> {
  safeParse: (v: unknown) => { success: true; data: T } | { success: false };
}

/** Drop rows that no longer match a schema instead of crashing the UI. */
export function validRows<T>(rows: unknown[], schema: SafeParser<T>): T[] {
  return rows.flatMap((r) => {
    const parsed = schema.safeParse(r);
    return parsed.success ? [parsed.data] : [];
  });
}
