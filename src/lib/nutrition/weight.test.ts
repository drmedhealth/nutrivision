import { describe, expect, it } from "vitest";
import { dailyWeights, latestWeight, weightChange } from "./weight";

const e = (id: string, day: string, kg: number, createdAt = "2026-01-01T00:00:00Z") => ({
  id,
  day,
  kg,
  createdAt,
});

describe("weight log helpers", () => {
  const entries = [
    e("c", "2026-03-10", 70.2),
    e("a", "2026-03-01", 72),
    e("b", "2026-03-01", 71.6, "2026-03-01T20:00:00Z"),
  ];

  it("keeps the last entry per day, oldest first", () => {
    expect(dailyWeights(entries)).toEqual([
      { day: "2026-03-01", kg: 71.6 },
      { day: "2026-03-10", kg: 70.2 },
    ]);
  });

  it("finds the latest entry by date, not insertion order", () => {
    expect(latestWeight(entries)?.id).toBe("c");
    expect(latestWeight([])).toBeNull();
  });

  it("reports the change across the log", () => {
    expect(weightChange(entries)).toBe(-1.4);
    expect(weightChange([entries[0] as (typeof entries)[number]])).toBeNull();
  });
});
