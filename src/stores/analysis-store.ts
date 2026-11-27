import { create } from "zustand";
import type { FoodItem, MealType, SwapSuggestion } from "@/lib/schemas";

export type AnalysisStatus = "idle" | "analyzing" | "ready" | "error";

export interface AnalysisDraft {
  name: string;
  mealType: MealType;
  items: FoodItem[];
  overallConfidence: number;
  aiSwaps: SwapSuggestion[];
  notes: string;
  /** Preview image (data URL) shown in the UI. */
  imageDataUrl: string | null;
  /** Small JPEG stored with the meal in IndexedDB. */
  thumbnail: string | null;
  source: "ai" | "demo" | "manual";
}

interface AnalysisState {
  status: AnalysisStatus;
  error: string | null;
  draft: AnalysisDraft | null;
  /** Preview shown while analysing (before a draft exists). */
  pendingImage: string | null;
  /** Increments on every successful analysis so the 3D burst replays. */
  burstKey: number;
  start: (imageDataUrl: string | null) => void;
  succeed: (draft: AnalysisDraft) => void;
  fail: (message: string) => void;
  reset: () => void;
  updateItem: (id: string, patch: Partial<Pick<FoodItem, "name" | "portionG">>) => void;
  removeItem: (id: string) => void;
  setMeta: (patch: Partial<Pick<AnalysisDraft, "name" | "mealType">>) => void;
}

export const useAnalysisStore = create<AnalysisState>()((set) => ({
  status: "idle",
  error: null,
  draft: null,
  pendingImage: null,
  burstKey: 0,
  start: (pendingImage) => set({ status: "analyzing", error: null, draft: null, pendingImage }),
  succeed: (draft) =>
    set((s) => ({
      status: "ready",
      draft,
      error: null,
      pendingImage: null,
      burstKey: s.burstKey + 1,
    })),
  fail: (error) => set({ status: "error", error }),
  reset: () => set({ status: "idle", error: null, draft: null, pendingImage: null }),
  updateItem: (id, patch) =>
    set((s) =>
      s.draft
        ? {
            draft: {
              ...s.draft,
              items: s.draft.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
            },
          }
        : s,
    ),
  removeItem: (id) =>
    set((s) =>
      s.draft ? { draft: { ...s.draft, items: s.draft.items.filter((i) => i.id !== id) } } : s,
    ),
  setMeta: (patch) => set((s) => (s.draft ? { draft: { ...s.draft, ...patch } } : s)),
}));
