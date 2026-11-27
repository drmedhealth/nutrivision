import { describe, expect, it } from "vitest";
import {
  cmToFtIn,
  flOzToMl,
  formatHeight,
  formatPortion,
  formatVolume,
  formatWeight,
  ftInToCm,
  gToOz,
  kgToLb,
  lbToKg,
  mlToFlOz,
  ozToG,
  portionFromDisplay,
  portionToDisplay,
} from "./units";

describe("unit conversion", () => {
  it("converts height both ways", () => {
    expect(cmToFtIn(180)).toEqual({ ft: 5, in: 11 });
    expect(cmToFtIn(182.88)).toEqual({ ft: 6, in: 0 });
    expect(ftInToCm(5, 11)).toBeCloseTo(180.3, 1);
  });

  it("never returns 12 inches", () => {
    expect(cmToFtIn(182.5).in).toBeLessThan(12);
  });

  it("converts weight, portions and volume", () => {
    expect(kgToLb(70)).toBe(154.3);
    expect(lbToKg(154.3)).toBeCloseTo(70, 1);
    expect(gToOz(100)).toBe(3.5);
    expect(ozToG(1)).toBe(28);
    expect(mlToFlOz(250)).toBe(8);
    expect(flOzToMl(8)).toBe(237);
  });

  it("round-trips portions through the display unit", () => {
    expect(portionToDisplay(150, "metric")).toBe(150);
    expect(portionFromDisplay(portionToDisplay(150, "imperial"), "imperial")).toBeCloseTo(150, -1);
  });

  it("formats values for each system", () => {
    expect(formatPortion(100, "metric")).toBe("100 g");
    expect(formatPortion(100, "imperial")).toBe("3.5 oz");
    expect(formatWeight(70, "imperial")).toBe("154.3 lb");
    expect(formatHeight(180, "imperial")).toBe("5 ft 11 in");
    expect(formatVolume(1500, "metric")).toBe("1.5 L");
    expect(formatVolume(500, "imperial")).toBe("17 fl oz");
  });
});
