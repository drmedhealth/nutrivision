import { beforeEach, describe, expect, it } from "vitest";
import { clearAllRecords } from "@/lib/db/records";
import { DEFAULT_PROFILE } from "@/lib/schemas";
import { useBodyStore } from "./body-store";
import { useProfileStore } from "./profile-store";

describe("body store", () => {
  beforeEach(async () => {
    await clearAllRecords();
    useBodyStore.getState().invalidate();
    useProfileStore.setState({ profile: DEFAULT_PROFILE });
  });

  it("updates the profile weight from the newest entry by date", async () => {
    await useBodyStore.getState().addWeight("2026-03-10", 70);
    expect(useProfileStore.getState().profile.weightKg).toBe(70);
    // An older back-dated entry must not override the latest weight.
    await useBodyStore.getState().addWeight("2026-03-01", 74);
    expect(useProfileStore.getState().profile.weightKg).toBe(70);
  });

  it("adds water and never goes below zero", async () => {
    await useBodyStore.getState().addWater("2026-03-10", 250);
    await useBodyStore.getState().addWater("2026-03-10", -500);
    expect(useBodyStore.getState().water["2026-03-10"]).toBe(0);
  });
});
