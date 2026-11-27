import { toast } from "sonner";
import { create } from "zustand";
import { deleteWeight, getWater, getWeights, putWeight, setWater } from "@/lib/db/records";
import { latestWeight } from "@/lib/nutrition/weight";
import type { WeightEntry } from "@/lib/schemas";
import { createId } from "@/lib/utils/id";
import { formatVolume } from "@/lib/units";
import { useProfileStore } from "./profile-store";
import { useSettingsStore } from "./settings-store";

interface BodyState {
  /** Water (ml) per day key, loaded on demand. */
  water: Record<string, number>;
  weights: WeightEntry[];
  weightsLoaded: boolean;
  loadWater: (day: string) => Promise<void>;
  addWater: (day: string, deltaMl: number) => Promise<void>;
  setWaterFor: (day: string, ml: number) => Promise<void>;
  loadWeights: () => Promise<void>;
  addWeight: (day: string, kg: number) => Promise<void>;
  removeWeight: (id: string) => Promise<void>;
  invalidate: () => void;
}

/** Keep the profile (and so the targets) in step with the newest weigh-in. */
function syncProfileWeight(entries: readonly WeightEntry[]) {
  const latest = latestWeight(entries);
  if (latest) useProfileStore.getState().setWeight(latest.kg);
}

export const useBodyStore = create<BodyState>()((set, get) => ({
  water: {},
  weights: [],
  weightsLoaded: false,
  loadWater: async (day) => {
    try {
      const ml = await getWater(day);
      set((s) => ({ water: { ...s.water, [day]: ml } }));
    } catch {
      // IndexedDB unavailable: leave as 0.
    }
  },
  addWater: async (day, delta) => {
    const before = get().water[day] ?? 0;
    const next = Math.max(0, before + delta);
    await get().setWaterFor(day, next);
    const amount = formatVolume(Math.abs(delta), useSettingsStore.getState().units);
    toast(`${delta > 0 ? "+" : "−"}${amount} water`, {
      id: "water",
      action: { label: "Undo", onClick: () => void get().setWaterFor(day, before) },
    });
  },
  setWaterFor: async (day, ml) => {
    set((s) => ({ water: { ...s.water, [day]: ml } }));
    try {
      await setWater(day, ml);
    } catch {
      toast.error("Couldn't save water intake.");
    }
  },
  loadWeights: async () => {
    try {
      set({ weights: await getWeights(), weightsLoaded: true });
    } catch {
      set({ weightsLoaded: true });
    }
  },
  addWeight: async (day, kg) => {
    const entry: WeightEntry = { id: createId(), day, kg, createdAt: new Date().toISOString() };
    await putWeight(entry);
    const weights = [...get().weights, entry];
    set({ weights });
    syncProfileWeight(weights);
  },
  removeWeight: async (id) => {
    const entry = get().weights.find((w) => w.id === id);
    await deleteWeight(id);
    const weights = get().weights.filter((w) => w.id !== id);
    set({ weights });
    syncProfileWeight(weights);
    if (entry)
      toast("Weight entry deleted", {
        action: {
          label: "Undo",
          onClick: () =>
            void putWeight(entry).then(() => {
              const restored = [...get().weights, entry];
              set({ weights: restored });
              syncProfileWeight(restored);
            }),
        },
      });
  },
  invalidate: () => set({ water: {}, weights: [], weightsLoaded: false }),
}));
