"use client";

import { useEffect, useMemo } from "react";
import { sumItems } from "@/lib/nutrition/totals";
import type { Meal, Nutrients } from "@/lib/schemas";
import { dayStart, lastNDays, toDayKey } from "@/lib/utils/date";
import { WINDOW_DAYS, useLogStore } from "@/stores/log-store";

export interface DaySummary {
  day: string;
  totals: Nutrients;
  meals: Meal[];
}

/** Pure: group meals by day across the trailing window (oldest first). */
export function summarizeDays(meals: readonly Meal[], days: readonly string[]): DaySummary[] {
  return days.map((day) => {
    const dayMeals = meals.filter((m) => m.day === day);
    return { day, meals: dayMeals, totals: sumItems(dayMeals.flatMap((m) => m.items)) };
  });
}

/** Loads the meal log once and exposes today's and the week's summaries. */
export function useLog() {
  const meals = useLogStore((s) => s.meals);
  const status = useLogStore((s) => s.status);
  const error = useLogStore((s) => s.error);
  const load = useLogStore((s) => s.load);

  useEffect(() => {
    if (useLogStore.getState().status === "idle") void load();
  }, [load]);

  // todayKey is a dependency so the window rolls over at local midnight.
  const todayKey = toDayKey();
  const week = useMemo(
    () => summarizeDays(meals, lastNDays(WINDOW_DAYS, dayStart(todayKey))),
    [meals, todayKey],
  );
  const today = week.find((d) => d.day === todayKey) ?? {
    day: todayKey,
    meals: [],
    totals: sumItems([]),
  };

  return { status, error, reload: load, week, today };
}
