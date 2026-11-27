import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { defaultConfig } from "@/lib/ai/providers";
import { PROVIDER_IDS, type ProviderConfig, type ProviderId } from "@/lib/ai/types";
import { detectDefaultUnits, type UnitSystem } from "@/lib/units";

export type QualitySetting = "auto" | "high" | "low" | "off";

interface SettingsState {
  activeProvider: ProviderId;
  configs: Record<ProviderId, ProviderConfig>;
  demoMode: boolean;
  quality: QualitySetting;
  /** Display units. Values are always stored in metric. */
  units: UnitSystem;
  setActiveProvider: (id: ProviderId) => void;
  updateConfig: (id: ProviderId, patch: Partial<Omit<ProviderConfig, "id">>) => void;
  resetConfig: (id: ProviderId) => void;
  setDemoMode: (on: boolean) => void;
  setQuality: (q: QualitySetting) => void;
  setUnits: (u: UnitSystem) => void;
}

const initialConfigs = Object.fromEntries(
  PROVIDER_IDS.map((id) => [id, defaultConfig(id)]),
) as Record<ProviderId, ProviderConfig>;

/**
 * Non-secret settings only. API keys live in the encrypted keystore
 * (`@/lib/crypto/keystore`), never in this store.
 */
export const SETTINGS_STORAGE_KEY = "nutrivision.settings.v1";

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      activeProvider: "anthropic",
      configs: initialConfigs,
      demoMode: true,
      quality: "auto",
      units: "metric",
      setActiveProvider: (activeProvider) => set({ activeProvider }),
      updateConfig: (id, patch) =>
        set((s) => ({ configs: { ...s.configs, [id]: { ...s.configs[id], ...patch, id } } })),
      resetConfig: (id) => set((s) => ({ configs: { ...s.configs, [id]: defaultConfig(id) } })),
      setDemoMode: (demoMode) => set({ demoMode }),
      setQuality: (quality) => set({ quality }),
      setUnits: (units) => set({ units }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ activeProvider, configs, demoMode, quality, units }) => ({
        activeProvider,
        configs,
        demoMode,
        quality,
        units,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsState>;
        return {
          ...current,
          ...p,
          // No saved preference yet: follow the browser locale (US → imperial).
          units: p.units ?? detectDefaultUnits(),
          configs: { ...current.configs, ...(p.configs ?? {}) },
        };
      },
    },
  ),
);
