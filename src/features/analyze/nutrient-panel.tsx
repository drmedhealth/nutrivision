import { NUTRIENT_META, formatNutrient } from "@/lib/nutrition/labels";
import type { NutrientKey, Nutrients } from "@/lib/schemas";

const MACROS: { key: NutrientKey; color: string }[] = [
  { key: "protein_g", color: "var(--protein)" },
  { key: "carbs_g", color: "var(--carbs)" },
  { key: "fat_g", color: "var(--fat)" },
  { key: "fiber_g", color: "var(--fiber)" },
];

const DETAIL: NutrientKey[] = [
  "sugar_g",
  "saturated_fat_g",
  "sodium_mg",
  "potassium_mg",
  "phosphorus_mg",
  "cholesterol_mg",
  "calcium_mg",
  "iron_mg",
  "vitamin_c_mg",
  "folate_mcg",
];

/** Totals for the current meal. Recalculates live as items are edited. */
export function NutrientPanel({ totals }: { totals: Nutrients }) {
  return (
    <div className="space-y-5" aria-live="polite">
      <div>
        <p className="text-sm text-fg-muted">Total energy</p>
        <p className="text-4xl font-semibold tracking-tight text-fg tabular-nums">
          {Math.round(totals.calories).toLocaleString()}
          <span className="ml-1 text-base font-normal text-fg-muted">kcal</span>
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {MACROS.map(({ key, color }) => (
          <div key={key} className="rounded-2xl bg-surface-2 p-3">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ background: color }}
              />
              {NUTRIENT_META[key].label}
            </dt>
            <dd className="mt-1 text-lg font-semibold text-fg tabular-nums">
              {formatNutrient(key, totals[key])}
            </dd>
          </div>
        ))}
      </dl>
      <details className="group">
        <summary className="cursor-pointer text-sm font-medium text-fg-muted hover:text-fg">
          Micronutrients &amp; more
        </summary>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
          {DETAIL.map((k) => (
            <div key={k} className="flex justify-between border-b border-border py-1">
              <dt className="text-fg-muted">{NUTRIENT_META[k].label}</dt>
              <dd className="text-fg tabular-nums">{formatNutrient(k, totals[k])}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
