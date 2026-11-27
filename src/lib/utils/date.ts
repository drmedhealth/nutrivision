/** Local calendar day as YYYY-MM-DD (not UTC, so late-night meals land on the right day). */
export function toDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** The last `n` day keys, oldest first, ending today. */
export function lastNDays(n: number, today: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(toDayKey(d));
  }
  return out;
}

/** Local midnight of a YYYY-MM-DD day key. */
export function dayStart(dayKey: string): Date {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function shortWeekday(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, {
    weekday: "short",
  });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function guessMealType(date: Date = new Date()): "breakfast" | "lunch" | "dinner" | "snack" {
  const h = date.getHours();
  if (h >= 5 && h < 11) return "breakfast";
  if (h >= 11 && h < 15) return "lunch";
  if (h >= 17 && h < 22) return "dinner";
  return "snack";
}

/** Shift a YYYY-MM-DD key by `delta` calendar days (DST-safe). */
export function addDays(dayKey: string, delta: number): string {
  const d = dayStart(dayKey);
  d.setDate(d.getDate() + delta);
  return toDayKey(d);
}

/** Every day key from `first` to `last` inclusive (empty if first > last). */
export function daysBetween(first: string, last: string): string[] {
  const out: string[] = [];
  if (!first || !last || first > last) return out;
  for (let d = first; d <= last && out.length < 3700; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Value for an <input type="datetime-local"> in local time. */
export function toDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${toDayKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Parse an <input type="datetime-local"> value; null when empty or invalid. */
export function fromDateTimeLocal(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "Today", "Yesterday" or a short date such as "Mon, 3 Mar". */
export function relativeDayLabel(dayKey: string, today: string = toDayKey()): string {
  if (dayKey === today) return "Today";
  if (dayKey === addDays(today, -1)) return "Yesterday";
  if (dayKey === addDays(today, 1)) return "Tomorrow";
  return dayStart(dayKey).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: dayKey.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });
}
