import { create } from "zustand";
import { PROVIDER_IDS, type ProviderId } from "@/lib/ai/types";
import { hasSecret } from "@/lib/crypto/keystore";

type KeyStatus = Record<ProviderId, boolean>;

const NO_KEYS = Object.fromEntries(PROVIDER_IDS.map((id) => [id, false])) as KeyStatus;

interface UIState {
  settingsOpen: boolean;
  paletteOpen: boolean;
  /** Set by the FPS monitor when "auto" quality detects a slow device. */
  autoDowngraded: boolean;
  /** Persisted stores have rehydrated from localStorage. */
  hydrated: boolean;
  /** Which providers have an encrypted key saved (never the key itself). */
  keyStatus: KeyStatus;
  openSettings: () => void;
  setSettingsOpen: (open: boolean) => void;
  setPaletteOpen: (open: boolean) => void;
  setAutoDowngraded: (v: boolean) => void;
  setHydrated: () => void;
  refreshKeyStatus: () => void;
}

export const useUIStore = create<UIState>()((set) => ({
  settingsOpen: false,
  paletteOpen: false,
  autoDowngraded: false,
  hydrated: false,
  keyStatus: NO_KEYS,
  openSettings: () => set({ settingsOpen: true, paletteOpen: false }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  setAutoDowngraded: (autoDowngraded) => set({ autoDowngraded }),
  setHydrated: () => set({ hydrated: true }),
  refreshKeyStatus: () =>
    set({
      keyStatus: Object.fromEntries(PROVIDER_IDS.map((id) => [id, hasSecret(id)])) as KeyStatus,
    }),
}));
