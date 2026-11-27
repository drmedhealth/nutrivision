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

export function cmToFtIn(cm: number): { ft: number; in: number } {
  const totalIn = cm / CM_PER_INCH;
  let ft = Math.floor(totalIn / 12);
  let inch = round(totalIn - ft * 12);
  if (inch >= 12) {
    ft += 1;
    inch -= 12;
  }
  return { ft, in: inch };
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
