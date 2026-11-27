import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  fromDateTimeLocal,
  relativeDayLabel,
  toDateTimeLocal,
  toDayKey,
} from "./date";

describe("date helpers", () => {
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30"); // EU DST change
  });

  it("lists days inclusively", () => {
    expect(daysBetween("2026-02-27", "2026-03-02")).toEqual([
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    ]);
    expect(daysBetween("2026-03-02", "2026-03-01")).toEqual([]);
  });

  it("round-trips datetime-local values in local time", () => {
    const d = new Date(2026, 4, 6, 7, 5);
    expect(toDateTimeLocal(d)).toBe("2026-05-06T07:05");
    expect(fromDateTimeLocal("2026-05-06T07:05")?.getTime()).toBe(d.getTime());
    expect(fromDateTimeLocal("")).toBeNull();
    expect(toDayKey(fromDateTimeLocal("2026-05-06T23:59") ?? new Date())).toBe("2026-05-06");
  });

  it("labels nearby days", () => {
    expect(relativeDayLabel("2026-05-06", "2026-05-06")).toBe("Today");
    expect(relativeDayLabel("2026-05-05", "2026-05-06")).toBe("Yesterday");
  });
});
