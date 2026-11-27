import { describe, expect, it } from "vitest";
import { computeBurstLayout } from "./burst-layout";

describe("computeBurstLayout", () => {
  it("allocates particles in proportion to macro grams", () => {
    const l = computeBurstLayout({ protein: 60, carbs: 30, fat: 10, fiber: 0 }, 200);
    const counts = [0, 0, 0, 0];
    l.macro.forEach((m) => {
      counts[m] = (counts[m] ?? 0) + 1;
    });
    expect(counts[0]).toBeGreaterThan(counts[1] ?? 0);
    expect(counts[1]).toBeGreaterThan(counts[2] ?? 0);
    expect(counts[3]).toBe(0);
    expect(l.count).toBe(counts.reduce((a, b) => a + b, 0));
  });

  it("sizes particles by macro grams and is deterministic", () => {
    const a = computeBurstLayout({ protein: 80, carbs: 5, fat: 5, fiber: 5 }, 100, 3);
    const b = computeBurstLayout({ protein: 80, carbs: 5, fat: 5, fiber: 5 }, 100, 3);
    expect(Array.from(a.target)).toEqual(Array.from(b.target));
    const avg = (macro: number) => {
      const s = Array.from(a.scale).filter((_, i) => a.macro[i] === macro);
      return s.reduce((x, y) => x + y, 0) / s.length;
    };
    expect(avg(0)).toBeGreaterThan(avg(1));
  });

  it("settles particles on their macro ring", () => {
    const l = computeBurstLayout({ protein: 20, carbs: 20, fat: 20, fiber: 20 }, 80);
    for (let i = 0; i < l.count; i++) {
      const r = Math.hypot(l.target[i * 3] ?? 0, l.target[i * 3 + 1] ?? 0);
      expect(Math.abs(r - (l.rings[l.macro[i] ?? 0]?.radius ?? 0))).toBeLessThan(0.05);
    }
    expect(l.rings.reduce((a, r) => a + r.arc, 0)).toBeCloseTo(Math.PI * 2);
  });

  it("handles an empty meal", () => {
    expect(computeBurstLayout({ protein: 0, carbs: 0, fat: 0, fiber: 0 }, 100).count).toBe(0);
  });
});
