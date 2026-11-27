import { describe, expect, it } from "vitest";
import { makeItem } from "@/lib/nutrition/test-fixtures";
import { DEFAULT_PROFILE, type Meal } from "@/lib/schemas";
import {
  combineRecords,
  makeBackup,
  parseBackup,
  serializeBackup,
  summarizeBackup,
  type BackupData,
} from "./backup";

const meal = (id: string, day: string, name = id): Meal => ({
  id,
  createdAt: `${day}T12:00:00.000Z`,
  day,
  mealType: "lunch",
  name,
  items: [makeItem("Rice", 100, { calories: 130 })],
  overallConfidence: 1,
  aiSwaps: [],
  notes: "",
  thumbnail: null,
  source: "manual",
});

const data: BackupData = {
  meals: [meal("a", "2026-01-01"), meal("b", "2026-01-03")],
  favorites: [],
  water: [{ day: "2026-01-01", ml: 1500 }],
  weights: [{ id: "w", day: "2026-01-01", kg: 70, createdAt: "x" }],
  plan: null,
  chat: [{ id: "c", role: "user", content: "hi" }],
  profile: { profile: DEFAULT_PROFILE, completed: true, waterGoalMl: null },
  settings: {
    activeProvider: "anthropic",
    configs: { anthropic: { model: "claude-opus-5-5", baseUrl: "" } },
    demoMode: false,
    quality: "auto",
    units: "metric",
  },
};

describe("backup", () => {
  it("round-trips through JSON and summarizes contents", () => {
    const text = serializeBackup(makeBackup(data, new Date("2026-02-01T00:00:00Z")));
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(summarizeBackup(parsed.backup)).toMatchObject({
      meals: 2,
      days: 2,
      weights: 1,
      chat: 1,
      profile: true,
      firstDay: "2026-01-01",
      lastDay: "2026-01-03",
    });
  });

  it("never writes API keys, even if passed in by mistake", () => {
    const withKey = {
      ...data,
      settings: { ...data.settings, apiKey: "sk-secret" },
    } as unknown as BackupData;
    expect(serializeBackup(makeBackup(withKey))).not.toContain("sk-secret");
  });

  it("migrates a bare list of meals (version 0)", () => {
    const parsed = parseBackup(JSON.stringify([meal("a", "2026-01-01")]));
    expect(parsed.ok && parsed.backup.data.meals).toHaveLength(1);
  });

  it("rejects invalid files and newer versions with clear messages", () => {
    expect(parseBackup("not json")).toMatchObject({ ok: false });
    expect(parseBackup(JSON.stringify({ app: "other" }))).toMatchObject({ ok: false });
    const future = parseBackup(JSON.stringify({ ...makeBackup(data), version: 99 }));
    expect(future.ok).toBe(false);
    expect(!future.ok && future.error).toMatch(/newer version/);
  });

  it("merges by id or replaces everything", () => {
    const current = {
      meals: [meal("a", "2026-01-01", "old"), meal("x", "2026-01-02")],
      favorites: [],
      water: [{ day: "2026-01-01", ml: 2000 }],
      weights: [],
    };
    const incoming = {
      meals: [meal("a", "2026-01-01", "new")],
      favorites: [],
      water: [{ day: "2026-01-01", ml: 1500 }],
      weights: [],
    };
    const merged = combineRecords(current, incoming, "merge");
    expect(merged.meals.map((m) => m.name).sort()).toEqual(["new", "x"]);
    expect(merged.water).toEqual([{ day: "2026-01-01", ml: 2000 }]);
    expect(combineRecords(current, incoming, "replace").meals).toHaveLength(1);
  });
});
