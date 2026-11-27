import { z } from "zod";
import {
  ChatTurnSchema,
  FavoriteSchema,
  SavedPlanSchema,
  WaterDaySchema,
  WeightEntrySchema,
  type Favorite,
  type SavedPlan,
  type WaterDay,
  type WeightEntry,
} from "@/lib/schemas";
import { db, validRows } from "./core";

/* Favorites ---------------------------------------------------------- */

export async function getFavorites(): Promise<Favorite[]> {
  const rows = validRows(await (await db()).getAll("favorites"), FavoriteSchema);
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function putFavorite(f: Favorite): Promise<void> {
  await (await db()).put("favorites", FavoriteSchema.parse(f));
}
export async function deleteFavorite(id: string): Promise<void> {
  await (await db()).delete("favorites", id);
}

/* Water -------------------------------------------------------------- */

export async function getWater(day: string): Promise<number> {
  const row = WaterDaySchema.safeParse(await (await db()).get("water", day));
  return row.success ? row.data.ml : 0;
}
export async function setWater(day: string, ml: number): Promise<void> {
  const value = WaterDaySchema.parse({ day, ml: Math.max(0, Math.round(ml)) });
  await (await db()).put("water", value);
}
export async function getAllWater(): Promise<WaterDay[]> {
  return validRows(await (await db()).getAll("water"), WaterDaySchema);
}

/* Weight ------------------------------------------------------------- */

export async function getWeights(): Promise<WeightEntry[]> {
  const rows = validRows(
    await (await db()).getAllFromIndex("weights", "by-day"),
    WeightEntrySchema,
  );
  return rows.sort((a, b) => a.day.localeCompare(b.day) || a.createdAt.localeCompare(b.createdAt));
}
export async function putWeight(entry: WeightEntry): Promise<void> {
  await (await db()).put("weights", WeightEntrySchema.parse(entry));
}
export async function deleteWeight(id: string): Promise<void> {
  await (await db()).delete("weights", id);
}

/* Key/value singletons ------------------------------------------------ */

const PLAN_KEY = "plan.latest";
const CHAT_KEY = "chat.history";
export const ChatHistorySchema = z.array(ChatTurnSchema);
export type ChatHistory = z.infer<typeof ChatHistorySchema>;

export async function getSavedPlan(): Promise<SavedPlan | null> {
  const parsed = SavedPlanSchema.safeParse(await (await db()).get("kv", PLAN_KEY));
  return parsed.success ? parsed.data : null;
}
export async function savePlan(plan: SavedPlan | null): Promise<void> {
  const d = await db();
  if (plan) await d.put("kv", SavedPlanSchema.parse(plan), PLAN_KEY);
  else await d.delete("kv", PLAN_KEY);
}

export async function getChatHistory(): Promise<ChatHistory> {
  const parsed = ChatHistorySchema.safeParse(await (await db()).get("kv", CHAT_KEY));
  return parsed.success ? parsed.data : [];
}
export async function saveChatHistory(turns: ChatHistory): Promise<void> {
  const d = await db();
  if (turns.length) await d.put("kv", ChatHistorySchema.parse(turns), CHAT_KEY);
  else await d.delete("kv", CHAT_KEY);
}

/** Wipe every record store (meals included). */
export async function clearAllRecords(): Promise<void> {
  const tx = (await db()).transaction(
    ["meals", "favorites", "water", "weights", "kv"],
    "readwrite",
  );
  await Promise.all([
    tx.objectStore("meals").clear(),
    tx.objectStore("favorites").clear(),
    tx.objectStore("water").clear(),
    tx.objectStore("weights").clear(),
    tx.objectStore("kv").clear(),
    tx.done,
  ]);
}
