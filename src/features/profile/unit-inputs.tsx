"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/field";
import { cmToFtIn, ftInToCm, kgToLb, lbToKg, type UnitSystem } from "@/lib/units";

const toNum = (v: string) => (v.trim() === "" ? Number.NaN : Number(v));

/** Height in cm (metric) or ft + in (imperial); always reports centimetres. */
export function HeightInput({
  cm,
  units,
  onChange,
  error,
}: {
  cm: number;
  units: UnitSystem;
  onChange: (cm: number) => void;
  error?: string;
}) {
  const initial = Number.isNaN(cm) ? { ft: Number.NaN, in: Number.NaN } : cmToFtIn(cm);
  const [ft, setFt] = useState(Number.isNaN(initial.ft) ? "" : String(initial.ft));
  const [inch, setInch] = useState(Number.isNaN(initial.in) ? "" : String(initial.in));

  if (units === "metric") {
    return (
      <Field label="Height (cm)" error={error}>
        {(p) => (
          <Input
            {...p}
            type="number"
            inputMode="decimal"
            min={120}
            max={230}
            value={Number.isNaN(cm) ? "" : cm}
            onChange={(e) => onChange(toNum(e.target.value))}
          />
        )}
      </Field>
    );
  }
  const update = (f: string, i: string) => {
    setFt(f);
    setInch(i);
    const feet = toNum(f);
    const inches = i.trim() === "" ? 0 : toNum(i);
    onChange(Number.isNaN(feet) || Number.isNaN(inches) ? Number.NaN : ftInToCm(feet, inches));
  };
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-fg">Height</legend>
      <div className="flex gap-2">
        <label className="flex flex-1 items-center gap-1.5 text-sm text-fg-muted">
          <Input
            type="number"
            inputMode="numeric"
            min={3}
            max={7}
            aria-label="Height, feet"
            aria-invalid={error ? true : undefined}
            value={ft}
            onChange={(e) => update(e.target.value, inch)}
          />
          ft
        </label>
        <label className="flex flex-1 items-center gap-1.5 text-sm text-fg-muted">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={11}
            aria-label="Height, inches"
            value={inch}
            onChange={(e) => update(ft, e.target.value)}
          />
          in
        </label>
      </div>
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Body weight in kg or lb; always reports kilograms. */
export function WeightInput({
  kg,
  units,
  onChange,
  error,
}: {
  kg: number;
  units: UnitSystem;
  onChange: (kg: number) => void;
  error?: string;
}) {
  const imperial = units === "imperial";
  const [text, setText] = useState(() =>
    Number.isNaN(kg) ? "" : String(imperial ? kgToLb(kg) : kg),
  );
  return (
    <Field label={imperial ? "Weight (lb)" : "Weight (kg)"} error={error}>
      {(p) => (
        <Input
          {...p}
          type="number"
          inputMode="decimal"
          step="0.1"
          min={imperial ? 66 : 30}
          max={imperial ? 661 : 300}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const n = toNum(e.target.value);
            onChange(Number.isNaN(n) ? n : imperial ? lbToKg(n) : n);
          }}
        />
      )}
    </Field>
  );
}
