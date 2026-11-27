"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/controls";
import { Field, Input } from "@/components/ui/field";
import type { FoodCandidate } from "@/lib/food/open-food-facts";
import { NUTRIENT_META } from "@/lib/nutrition/labels";
import { MANUAL_FIELDS, buildManualItem, type ManualField } from "@/lib/nutrition/manual";
import type { FoodItem, Nutrients } from "@/lib/schemas";
import { portionFromDisplay, portionToDisplay, portionUnit } from "@/lib/units";
import { createId } from "@/lib/utils/id";
import { useSettingsStore } from "@/stores/settings-store";

type Basis = "per100g" | "total";

export interface ManualPrefill {
  name: string;
  grams: number;
  per100g: Nutrients;
  source: string;
}

export function prefillFromCandidate(c: FoodCandidate): ManualPrefill {
  return {
    name:
      c.brand && !c.name.toLowerCase().includes(c.brand.toLowerCase())
        ? `${c.name} (${c.brand})`.slice(0, 80)
        : c.name,
    grams: c.servingG ?? 100,
    per100g: c.per100g,
    source: c.servingLabel
      ? `Open Food Facts · serving ${c.servingLabel}`
      : "Open Food Facts · per 100 g",
  };
}

const blankValues = (): Record<ManualField, string> =>
  Object.fromEntries(MANUAL_FIELDS.map((k) => [k, ""])) as Record<ManualField, string>;

const fmt = (v: number) => String(Math.round(v * 10) / 10);

/** Add a food by hand: name, portion and nutrients per 100 g or for the whole portion. */
export function ManualFoodForm({
  prefill,
  onAdd,
}: {
  prefill?: ManualPrefill | null;
  onAdd: (item: FoodItem) => void;
}) {
  const units = useSettingsStore((s) => s.units);
  const unit = portionUnit(units);
  const [name, setName] = useState(prefill?.name ?? "");
  const [portion, setPortion] = useState(String(portionToDisplay(prefill?.grams ?? 100, units)));
  const [basis, setBasis] = useState<Basis>("per100g");
  const [values, setValues] = useState<Record<ManualField, string>>(() => {
    const v = blankValues();
    if (prefill) for (const k of MANUAL_FIELDS) v[k] = fmt(prefill.per100g[k]);
    return v;
  });
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const typed: Partial<Nutrients> = {};
    for (const k of MANUAL_FIELDS) {
      if (values[k].trim() === "") continue;
      typed[k] = Number(values[k]);
    }
    // Keep the extra micronutrients from a database match when values are per 100 g.
    const extra = prefill && basis === "per100g" ? prefill.per100g : {};
    const result = buildManualItem(
      {
        name,
        grams: portionFromDisplay(Number(portion), units),
        basis,
        values: { ...extra, ...typed },
      },
      createId,
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    onAdd(result.item);
    setName("");
    setValues(blankValues());
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label="Add a food item">
      {prefill ? <p className="text-xs text-fg-subtle">Source: {prefill.source}</p> : null}
      <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
        <Field label="Food name">
          {(p) => (
            <Input
              {...p}
              value={name}
              maxLength={80}
              placeholder="e.g. Banana"
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
        <Field label={`Portion (${unit})`}>
          {(p) => (
            <Input
              {...p}
              type="number"
              inputMode="decimal"
              min={0}
              step={unit === "g" ? 1 : 0.5}
              value={portion}
              onChange={(e) => setPortion(e.target.value)}
            />
          )}
        </Field>
      </div>
      <div className="space-y-1.5">
        <span className="text-sm font-medium text-fg">Nutrition values are</span>
        <Segmented<Basis>
          label="Nutrition values basis"
          className="w-full"
          value={basis}
          onChange={setBasis}
          options={[
            { value: "per100g", label: "Per 100 g" },
            { value: "total", label: "For this portion" },
          ]}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {MANUAL_FIELDS.map((k) => (
          <Field key={k} label={`${NUTRIENT_META[k].label} (${NUTRIENT_META[k].unit})`}>
            {(p) => (
              <Input
                {...p}
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={values[k]}
                placeholder="0"
                onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
              />
            )}
          </Field>
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="secondary">
        <Plus className="size-4" aria-hidden="true" /> Add item
      </Button>
    </form>
  );
}
