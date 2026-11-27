import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SETTINGS_STORAGE_KEY, useSettingsStore } from "./settings-store";

function setLocale(tag: string) {
  vi.spyOn(navigator, "languages", "get").mockReturnValue([tag]);
  vi.spyOn(navigator, "language", "get").mockReturnValue(tag);
}

describe("settings store units default", () => {
  beforeEach(() => {
    useSettingsStore.setState({ units: "metric" });
    // setState above is persisted; start each case with nothing saved.
    localStorage.clear();
  });
  afterEach(() => localStorage.clear());

  it("defaults to imperial for a US browser with no saved preference", async () => {
    setLocale("en-US");
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().units).toBe("imperial");
  });

  it("defaults to metric elsewhere", async () => {
    setLocale("en-GB");
    useSettingsStore.setState({ units: "imperial" });
    localStorage.clear();
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().units).toBe("metric");
  });

  it("keeps a saved preference regardless of locale", async () => {
    setLocale("en-US");
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { units: "metric" }, version: 1 }),
    );
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().units).toBe("metric");
  });

  it("applies the locale default when other settings were saved but units were not", async () => {
    setLocale("en-US");
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { demoMode: true }, version: 1 }),
    );
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().units).toBe("imperial");
  });
});
