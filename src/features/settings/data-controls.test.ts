import { beforeEach, describe, expect, it } from "vitest";
import { serializeBackup } from "@/lib/backup";
import { saveSecret } from "@/lib/crypto/keystore";
import { clearAllRecords, readAllRecords, setWater } from "@/lib/db/records";
import { putMeal } from "@/lib/db/meals";
import { makeItem } from "@/lib/nutrition/test-fixtures";
import { DEFAULT_PROFILE } from "@/lib/schemas";
import { useProfileStore } from "@/stores/profile-store";
import { applyBackup, collectBackup } from "./data-controls";

describe("backup collection and restore", () => {
  beforeEach(async () => {
    await clearAllRecords();
    useProfileStore.setState({ profile: { ...DEFAULT_PROFILE, age: 50 }, completed: true });
  });

  it("exports records, profile and settings but never API keys, and restores them", async () => {
    await saveSecret("anthropic", "sk-ant-super-secret");
    await putMeal({
      id: "m1",
      createdAt: "2026-01-01T12:00:00.000Z",
      day: "2026-01-01",
      mealType: "lunch",
      name: "Soup",
      items: [makeItem("Soup", 300, { calories: 200 })],
      overallConfidence: 1,
      aiSwaps: [],
      notes: "",
      thumbnail: null,
      source: "manual",
    });
    await setWater("2026-01-01", 1200);

    const backup = await collectBackup();
    const text = serializeBackup(backup);
    expect(text).not.toContain("sk-ant-super-secret");
    expect(backup.data.meals).toHaveLength(1);
    expect(backup.data.profile?.profile.age).toBe(50);

    await clearAllRecords();
    useProfileStore.setState({ profile: DEFAULT_PROFILE, completed: false });
    await applyBackup(backup, "replace");
    const restored = await readAllRecords();
    expect(restored.meals.map((m) => m.name)).toEqual(["Soup"]);
    expect(restored.water).toEqual([{ day: "2026-01-01", ml: 1200 }]);
    expect(useProfileStore.getState().profile.age).toBe(50);
    expect(useProfileStore.getState().completed).toBe(true);
  });
});
