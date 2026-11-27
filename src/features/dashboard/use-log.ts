"use client";

import { useCallback, useEffect, useMemo } from "react";
import { sumItems } from "@/lib/nutrition/totals";
import type { Meal, Nutrients } from "@/lib/schemas";
import { addDays, daysBetween, toDayKey } from "@/lib/utils/date";
import { WINDOW_DAYS, useLogStore } from "@/stores/log-store";

export interface DaySummary {
  day: string;
  totals: Nutrients;
  meals: Meal[];
}

/** Pure: group meals by day across the given days (oldest first). */
export function summarizeDays(meals: readonly Meal[], days: readonly string[]): DaySummary[] {
  return days.map((day) => {
    const dayMeals = meals.filter((m) => m.day === day);
    return { day, meals: dayMeals, totals: sumItems(dayMeals.flatMap((m) => m.items)) };
  });
}

const empty = (d: string): DaySummary => ({ day: d, meals: [], totals: sumItems([]) });

/**
 * Meal log around a selected day (default today): the selected day's summary,
 * the trailing `windowDays` for trends, and today's summary (for chat context).
 */
export function useLog(selectedDay?: string, windowDays: number = WINDOW_DAYS) {
  const meals = useLogStore((s) => s.meals);
  const status = useLogStore((s) => s.status);
  const error = useLogStore((s) => s.error);
  const loggedDays = useLogStore((s) => s.loggedDays);
  const ensureRange = useLogStore((s) => s.ensureRange);

  // todayKey is a dependency so the window rolls over at local midnight.
  const todayKey = toDayKey();
  const day = selectedDay ?? todayKey;
  const first = addDays(day, -(windowDays - 1));

  const reload = useCallback(async () => {
    await ensureRange(first, day);
    if (day !== todayKey) await ensureRange(todayKey, todayKey);
  }, [ensureRange, first, day, todayKey]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const week = useMemo(() => summarizeDays(meals, daysBetween(first, day)), [meals, first, day]);
  const selected = week.find((d) => d.day === day) ?? empty(day);
  const today = useMemo(
    () => summarizeDays(meals, [todayKey])[0] ?? empty(todayKey),
    [meals, todayKey],
  );

  return { status, error, reload, week, selected, today, todayKey, loggedDays };
}
