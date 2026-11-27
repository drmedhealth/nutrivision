import type { WeightEntry } from "@/lib/schemas";

/** One value per day (the last entry that day), oldest first. */
export function dailyWeights(entries: readonly WeightEntry[]): { day: string; kg: number }[] {
  const byDay = new Map<string, WeightEntry>();
  for (const e of [...entries].sort(
    (a, b) => a.day.localeCompare(b.day) || a.createdAt.localeCompare(b.createdAt),
  ))
    byDay.set(e.day, e);
  return [...byDay.values()].map((e) => ({ day: e.day, kg: e.kg }));
}

/** The most recent weight by date, or null. */
export function latestWeight(entries: readonly WeightEntry[]): WeightEntry | null {
  const sorted = [...entries].sort(
    (a, b) => b.day.localeCompare(a.day) || b.createdAt.localeCompare(a.createdAt),
  );
  return sorted[0] ?? null;
}

/** Change from the first to the last daily value (kg), or null with fewer than two days. */
export function weightChange(entries: readonly WeightEntry[]): number | null {
  const days = dailyWeights(entries);
  if (days.length < 2) return null;
  const first = days[0]?.kg ?? 0;
  const last = days[days.length - 1]?.kg ?? 0;
  return Math.round((last - first) * 10) / 10;
}
