/**
 * Versioned backup / restore of everything the app stores, EXCEPT API keys.
 * Pure parsing and merging live here; the IndexedDB / store wiring is in
 * `@/features/settings/data-controls`.
 */
import { z } from "zod";
import { PROVIDER_IDS } from "@/lib/ai/types";
import {
  ChatTurnSchema,
  FavoriteSchema,
  MealSchema,
  ProfileSchema,
  SavedPlanSchema,
  WaterDaySchema,
  WeightEntrySchema,
  type Favorite,
  type Meal,
  type WaterDay,
  type WeightEntry,
} from "@/lib/schemas";

export const BACKUP_APP = "nutrivision";
export const BACKUP_VERSION = 1;

const ProviderSettingsSchema = z.object({
  model: z.string().max(200),
  baseUrl: z.string().max(500),
});

export const BackupSettingsSchema = z.object({
  activeProvider: z.enum(PROVIDER_IDS),
  configs: z.partialRecord(z.enum(PROVIDER_IDS), ProviderSettingsSchema),
  demoMode: z.boolean(),
  quality: z.enum(["auto", "high", "low", "off"]),
  units: z.enum(["metric", "imperial"]),
});
export type BackupSettings = z.infer<typeof BackupSettingsSchema>;

export const BackupDataSchema = z.object({
  meals: z.array(MealSchema),
  favorites: z.array(FavoriteSchema),
  water: z.array(WaterDaySchema),
  weights: z.array(WeightEntrySchema),
  plan: SavedPlanSchema.nullable(),
  chat: z.array(ChatTurnSchema),
  profile: z
    .object({
      profile: ProfileSchema,
      completed: z.boolean(),
      waterGoalMl: z.number().min(500).max(8000).nullable(),
    })
    .nullable(),
  settings: BackupSettingsSchema.nullable(),
});
export type BackupData = z.infer<typeof BackupDataSchema>;

export const BackupSchema = z.object({
  app: z.literal(BACKUP_APP),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.string(),
  data: BackupDataSchema,
});
export type Backup = z.infer<typeof BackupSchema>;

export function makeBackup(data: BackupData, now: Date = new Date()): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
}

/** Keys that must never appear in an export, whatever a future refactor passes in. */
const SECRET_KEY = /(api[-_]?key|secret|token|authorization|password)/i;

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup, (k, v: unknown) => (SECRET_KEY.test(k) ? undefined : v), 2);
}

/**
 * Bring older backup shapes up to the current version.
 * - version 0 (pre-0.2 / hand-made): a bare array of meals, or `{ meals: [...] }`.
 */
export function migrateBackup(raw: unknown): unknown {
  if (Array.isArray(raw)) return migrateBackup({ meals: raw });
  if (raw && typeof raw === "object" && !("version" in raw) && "meals" in raw) {
    const meals = (raw as { meals: unknown }).meals;
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: new Date(0).toISOString(),
      data: {
        meals,
        favorites: [],
        water: [],
        weights: [],
        plan: null,
        chat: [],
        profile: null,
        settings: null,
      },
    };
  }
  return raw;
}

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string };

export function parseBackup(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file isn't valid JSON." };
  }
  const migrated = migrateBackup(json);
  if (migrated && typeof migrated === "object" && "version" in migrated) {
    const v = (migrated as { version: unknown }).version;
    if (typeof v === "number" && v > BACKUP_VERSION)
      return {
        ok: false,
        error: "This backup was made by a newer version of NutriVision. Update the app first.",
      };
  }
  const parsed = BackupSchema.safeParse(migrated);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: `This doesn't look like a NutriVision backup (${issue ? `${issue.path.join(".") || "file"}: ${issue.message}` : "invalid"}).`,
    };
  }
  return { ok: true, backup: parsed.data };
}

export interface BackupSummary {
  meals: number;
  days: number;
  favorites: number;
  water: number;
  weights: number;
  plan: boolean;
  chat: number;
  profile: boolean;
  settings: boolean;
  firstDay: string | null;
  lastDay: string | null;
}

export function summarizeBackup(b: Backup): BackupSummary {
  const days = [...new Set(b.data.meals.map((m) => m.day))].sort();
  return {
    meals: b.data.meals.length,
    days: days.length,
    favorites: b.data.favorites.length,
    water: b.data.water.length,
    weights: b.data.weights.length,
    plan: b.data.plan !== null,
    chat: b.data.chat.length,
    profile: b.data.profile !== null,
    settings: b.data.settings !== null,
    firstDay: days[0] ?? null,
    lastDay: days[days.length - 1] ?? null,
  };
}

function mergeById<T extends { id: string }>(current: readonly T[], incoming: readonly T[]): T[] {
  const map = new Map(current.map((x) => [x.id, x]));
  for (const x of incoming) map.set(x.id, x);
  return [...map.values()];
}

/**
 * "merge": records with the same id are replaced by the backup's copy, others
 * are kept; water takes the larger of the two values per day. "replace":
 * the backup wins entirely.
 */
export function combineRecords(
  current: { meals: Meal[]; favorites: Favorite[]; water: WaterDay[]; weights: WeightEntry[] },
  incoming: { meals: Meal[]; favorites: Favorite[]; water: WaterDay[]; weights: WeightEntry[] },
  mode: "merge" | "replace",
) {
  if (mode === "replace") return incoming;
  const water = new Map(current.water.map((w) => [w.day, w.ml]));
  for (const w of incoming.water) water.set(w.day, Math.max(w.ml, water.get(w.day) ?? 0));
  return {
    meals: mergeById(current.meals, incoming.meals),
    favorites: mergeById(current.favorites, incoming.favorites),
    weights: mergeById(current.weights, incoming.weights),
    water: [...water.entries()].map(([day, ml]) => ({ day, ml })),
  };
}
