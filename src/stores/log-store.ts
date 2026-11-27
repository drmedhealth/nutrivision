import { create } from "zustand";
import { deleteMeal, getLoggedDays, getMealsInRange, putMeal } from "@/lib/db/meals";
import type { Meal } from "@/lib/schemas";
import { daysBetween, lastNDays } from "@/lib/utils/date";

type Status = "idle" | "loading" | "ready" | "error";

interface LogState {
  /** Every meal loaded so far (any day), oldest first. */
  meals: Meal[];
  /** Day keys whose meals are loaded (so revisiting a day is instant). */
  loadedDays: string[];
  /** All days that have at least one meal (calendar markers). */
  loggedDays: string[];
  status: Status;
  error: string | null;
  /** Load the trailing week ending today. */
  load: () => Promise<void>;
  /** Make sure meals for [first, last] are loaded. */
  ensureRange: (first: string, last: string) => Promise<void>;
  saveMeal: (meal: Meal) => Promise<void>;
  removeMeal: (id: string) => Promise<Meal | undefined>;
  /** Forget everything cached (after an import or wipe). */
  invalidate: () => void;
}

export const WINDOW_DAYS = 7;

const byCreated = (a: Meal, b: Meal) => a.createdAt.localeCompare(b.createdAt);

function withDay(days: readonly string[], day: string): string[] {
  return days.includes(day) ? [...days] : [...days, day].sort();
}

export const useLogStore = create<LogState>()((set, get) => ({
  meals: [],
  loadedDays: [],
  loggedDays: [],
  status: "idle",
  error: null,
  load: async () => {
    const days = lastNDays(WINDOW_DAYS);
    await get().ensureRange(days[0] ?? "", days[days.length - 1] ?? "");
  },
  ensureRange: async (first, last) => {
    const wanted = daysBetween(first, last);
    const loaded = new Set(get().loadedDays);
    const missing = wanted.filter((d) => !loaded.has(d));
    if (missing.length === 0 && get().status === "ready") return;
    if (get().status !== "ready") set({ status: "loading", error: null });
    try {
      const from = missing[0] ?? first;
      const to = missing[missing.length - 1] ?? last;
      const [rows, loggedDays] = await Promise.all([getMealsInRange(from, to), getLoggedDays()]);
      const fetched = new Set(daysBetween(from, to));
      set((s) => ({
        meals: [...s.meals.filter((m) => !fetched.has(m.day)), ...rows].sort(byCreated),
        loadedDays: [...new Set([...s.loadedDays, ...fetched])].sort(),
        loggedDays,
        status: "ready",
        error: null,
      }));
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
      return {
        meals: [...others, meal].sort(byCreated),
        loggedDays: withDay(s.loggedDays, meal.day),
      };
    });
  },
  removeMeal: async (id) => {
    const existing = get().meals.find((m) => m.id === id);
    await deleteMeal(id);
    set((s) => {
      const meals = s.meals.filter((m) => m.id !== id);
      const loggedDays =
        existing && !meals.some((m) => m.day === existing.day)
          ? s.loggedDays.filter((d) => d !== existing.day)
          : s.loggedDays;
      return { meals, loggedDays };
    });
    return existing;
  },
  invalidate: () => set({ meals: [], loadedDays: [], loggedDays: [], status: "idle", error: null }),
}));
