/**
 * Metric/imperial conversion. Everything is stored in metric (cm, kg, g, ml);
 * these helpers only convert at the UI edge.
 */
export type UnitSystem = "metric" | "imperial";

export const CM_PER_INCH = 2.54;
export const KG_PER_LB = 0.45359237;
export const G_PER_OZ = 28.349523125;
export const ML_PER_FL_OZ = 29.5735295625;

const round = (v: number, dp = 0) => {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
};

/**
 * Centimetres to feet + inches. `dp` is the inch precision: whole inches for
 * display, one decimal for inputs so a value typed in ft/in survives the
 * round trip through centimetres.
 */
export function cmToFtIn(cm: number, dp = 0): { ft: number; in: number } {
  const totalIn = round(cm / CM_PER_INCH, dp);
  const ft = Math.floor(totalIn / 12);
  return { ft, in: round(totalIn - ft * 12, dp) };
}

export function ftInToCm(ft: number, inch: number): number {
  return round((ft * 12 + inch) * CM_PER_INCH, 1);
}

export const kgToLb = (kg: number) => round(kg / KG_PER_LB, 1);
export const lbToKg = (lb: number) => round(lb * KG_PER_LB, 2);
export const gToOz = (g: number) => round(g / G_PER_OZ, 1);
export const ozToG = (oz: number) => round(oz * G_PER_OZ);
export const mlToFlOz = (ml: number) => round(ml / ML_PER_FL_OZ);
export const flOzToMl = (oz: number) => round(oz * ML_PER_FL_OZ);

/** Body measurement limits (stored units), shared by the schema and the inputs. */
export const HEIGHT_CM_RANGE = { min: 120, max: 230 } as const;
export const WEIGHT_KG_RANGE = { min: 30, max: 300 } as const;

/** Imperial limits that convert back inside the metric range (one decimal). */
const ceil1 = (v: number) => Math.ceil(round(v * 10, 6)) / 10;
const floor1 = (v: number) => Math.floor(round(v * 10, 6)) / 10;
const ftInLabel = (totalIn: number) => {
  const ft = Math.floor(totalIn / 12);
  return `${ft} ft ${round(totalIn - ft * 12, 1)} in`;
};

/** Validation message for height, in the active unit. */
export function heightRangeMessage(units: UnitSystem): string {
  if (units === "metric")
    return `Enter a height between ${HEIGHT_CM_RANGE.min} and ${HEIGHT_CM_RANGE.max} cm.`;
  const min = ftInLabel(ceil1(HEIGHT_CM_RANGE.min / CM_PER_INCH));
  const max = ftInLabel(floor1(HEIGHT_CM_RANGE.max / CM_PER_INCH));
  return `Enter a height between ${min} and ${max} (inches 0 to 11.9).`;
}

/** Validation message for body weight, in the active unit. */
export function weightRangeMessage(units: UnitSystem): string {
  if (units === "metric")
    return `Enter a weight between ${WEIGHT_KG_RANGE.min} and ${WEIGHT_KG_RANGE.max} kg.`;
  const min = ceil1(WEIGHT_KG_RANGE.min / KG_PER_LB);
  const max = floor1(WEIGHT_KG_RANGE.max / KG_PER_LB);
  return `Enter a weight between ${min} and ${max} lb.`;
}

/** Regions that use US customary units for body measurements. */
const IMPERIAL_REGIONS = new Set(["US", "LR", "MM"]);

/** Default unit system for a BCP 47 locale tag such as `en-US`. */
export function defaultUnitsForLocale(locale: string | undefined | null): UnitSystem {
  if (!locale) return "metric";
  try {
    const region = new Intl.Locale(locale).region;
    return region && IMPERIAL_REGIONS.has(region.toUpperCase()) ? "imperial" : "metric";
  } catch {
    return "metric";
  }
}

/** Default unit system for this browser (metric outside the browser). */
export function detectDefaultUnits(): UnitSystem {
  if (typeof navigator === "undefined") return "metric";
  return defaultUnitsForLocale(navigator.languages?.[0] ?? navigator.language);
}

/** Display a food portion stored in grams. */
export function formatPortion(g: number, units: UnitSystem): string {
  return units === "imperial" ? `${gToOz(g)} oz` : `${Math.round(g)} g`;
}

/** Display a body weight stored in kilograms. */
export function formatWeight(kg: number, units: UnitSystem): string {
  return units === "imperial" ? `${kgToLb(kg)} lb` : `${round(kg, 1)} kg`;
}

/** Display a height stored in centimetres. */
export function formatHeight(cm: number, units: UnitSystem): string {
  if (units === "metric") return `${Math.round(cm)} cm`;
  const { ft, in: inch } = cmToFtIn(cm);
  return `${ft} ft ${inch} in`;
}

/** Display a fluid volume stored in millilitres. */
export function formatVolume(ml: number, units: UnitSystem): string {
  if (units === "imperial") return `${mlToFlOz(ml)} fl oz`;
  return ml >= 1000 ? `${round(ml / 1000, 2)} L` : `${Math.round(ml)} ml`;
}

/** Portion input helpers: the value shown in the input and back to grams. */
export const portionToDisplay = (g: number, units: UnitSystem) =>
  units === "imperial" ? gToOz(g) : Math.round(g);
export const portionFromDisplay = (v: number, units: UnitSystem) =>
  units === "imperial" ? ozToG(v) : Math.round(v);
export const portionUnit = (units: UnitSystem) => (units === "imperial" ? "oz" : "g");
export const portionStep = (units: UnitSystem) => (units === "imperial" ? 0.5 : 10);
