import { create } from "zustand";
import { deleteMeal, getMealsForDays, putMeal } from "@/lib/db/meals";
import type { Meal } from "@/lib/schemas";
import { lastNDays } from "@/lib/utils/date";

type Status = "idle" | "loading" | "ready" | "error";

interface LogState {
  meals: Meal[];
  status: Status;
  error: string | null;
  /** Load the trailing window of days from IndexedDB. */
  load: () => Promise<void>;
  saveMeal: (meal: Meal) => Promise<void>;
  removeMeal: (id: string) => Promise<Meal | undefined>;
}

export const WINDOW_DAYS = 7;

export const useLogStore = create<LogState>()((set, get) => ({
  meals: [],
  status: "idle",
  error: null,
  load: async () => {
    if (get().status === "loading") return;
    set({ status: "loading", error: null });
    try {
      const meals = await getMealsForDays(lastNDays(WINDOW_DAYS));
      set({ meals, status: "ready" });
    } catch (err) {
      set({
        status: "error",
        error: err instanceof Error ? err.message : "Could not open the local database.",
      });
    }
  },
  saveMeal: async (meal) => {
    await putMeal(meal);
    set((s) => {
      const others = s.meals.filter((m) => m.id !== meal.id);
      return { meals: [...others, meal].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) };
    });
  },
  removeMeal: async (id) => {
    const existing = get().meals.find((m) => m.id === id);
    await deleteMeal(id);
    set((s) => ({ meals: s.meals.filter((m) => m.id !== id) }));
    return existing;
  },
}));
