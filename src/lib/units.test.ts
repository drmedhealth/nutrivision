import { describe, expect, it } from "vitest";
import {
  cmToFtIn,
  defaultUnitsForLocale,
  heightRangeMessage,
  weightRangeMessage,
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

  it("uses the exact US definitions (1 in = 2.54 cm, 1 lb = 0.45359237 kg)", () => {
    expect(ftInToCm(5, 10)).toBe(177.8);
    expect(ftInToCm(6, 0)).toBe(182.9);
    expect(lbToKg(180)).toBe(81.65);
    expect(lbToKg(1)).toBe(0.45);
  });

  it("round-trips ft/in and lb through metric storage without drift", () => {
    for (let ft = 3; ft <= 7; ft++) {
      for (let tenths = 0; tenths <= 119; tenths++) {
        const inch = tenths / 10;
        expect(cmToFtIn(ftInToCm(ft, inch), 1)).toEqual({ ft, in: inch });
      }
    }
    for (let t = 662; t <= 6613; t++) {
      const lb = t / 10;
      expect(kgToLb(lbToKg(lb))).toBe(lb);
    }
  });

  it("rounds inches to the requested precision and carries 12 in into a foot", () => {
    expect(cmToFtIn(179.07, 1)).toEqual({ ft: 5, in: 10.5 });
    expect(cmToFtIn(182.8, 1)).toEqual({ ft: 6, in: 0 });
  });

  it("phrases validation ranges in the active unit, inside the stored range", () => {
    expect(heightRangeMessage("metric")).toBe("Enter a height between 120 and 230 cm.");
    expect(heightRangeMessage("imperial")).toBe(
      "Enter a height between 3 ft 11.3 in and 7 ft 6.5 in (inches 0 to 11.9).",
    );
    expect(weightRangeMessage("metric")).toBe("Enter a weight between 30 and 300 kg.");
    expect(weightRangeMessage("imperial")).toBe("Enter a weight between 66.2 and 661.3 lb.");
    expect(ftInToCm(3, 11.3)).toBeGreaterThanOrEqual(120);
    expect(ftInToCm(7, 6.5)).toBeLessThanOrEqual(230);
    expect(lbToKg(66.2)).toBeGreaterThanOrEqual(30);
    expect(lbToKg(661.3)).toBeLessThanOrEqual(300);
  });
});

describe("defaultUnitsForLocale", () => {
  it.each([
    ["en-US", "imperial"],
    ["es-US", "imperial"],
    ["en-LR", "imperial"],
    ["my-MM", "imperial"],
    ["en-us", "imperial"],
    ["en-GB", "metric"],
    ["en-CA", "metric"],
    ["en", "metric"],
    ["de-DE", "metric"],
    ["", "metric"],
    [undefined, "metric"],
    ["not a locale!", "metric"],
  ] as const)("%s → %s", (locale, expected) => {
    expect(defaultUnitsForLocale(locale)).toBe(expected);
  });
});
