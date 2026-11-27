"use client";

import { useId, useState } from "react";
import { Segmented } from "@/components/ui/controls";
import { Field, Input } from "@/components/ui/field";
import { cmToFtIn, ftInToCm, kgToLb, lbToKg, type UnitSystem } from "@/lib/units";
import { cn } from "@/lib/utils/cn";
import { useSettingsStore } from "@/stores/settings-store";

const toNum = (v: string) => (v.trim() === "" ? Number.NaN : Number(v));
const round1 = (v: number) => Math.round(v * 10) / 10;

/**
 * Imperial / Metric switch bound to the global units setting, so the profile,
 * dashboard, portions and water all follow the choice. Keyboard: Tab to the
 * group, arrow keys to switch (radio group semantics).
 */
export function UnitsToggle({ className }: { className?: string }) {
  const units = useSettingsStore((s) => s.units);
  const setUnits = useSettingsStore((s) => s.setUnits);
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2", className)}>
      <span className="text-sm font-medium text-fg" aria-hidden="true">
        Units
      </span>
      <Segmented<UnitSystem>
        label="Units"
        size="sm"
        value={units}
        onChange={setUnits}
        options={[
          { value: "imperial", label: "Imperial (ft/in, lb)" },
          { value: "metric", label: "Metric (cm, kg)" },
        ]}
      />
    </div>
  );
}

interface HeightProps {
  cm: number;
  units: UnitSystem;
  onChange: (cm: number) => void;
  error?: string;
}

/**
 * Height in cm (metric) or ft + in (imperial); always reports centimetres.
 * Remounts when the unit system changes so whatever was typed is converted
 * into the new unit instead of being cleared.
 */
export function HeightInput(props: HeightProps) {
  return props.units === "metric" ? (
    <MetricHeight key="metric" {...props} />
  ) : (
    <ImperialHeight key="imperial" {...props} />
  );
}

function MetricHeight({ cm, onChange, error }: HeightProps) {
  const [text, setText] = useState(() => (Number.isNaN(cm) ? "" : String(round1(cm))));
  return (
    <Field label="Height (cm)" error={error}>
      {(p) => (
        <Input
          {...p}
          type="number"
          inputMode="decimal"
          step="0.1"
          min={120}
          max={230}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onChange(toNum(e.target.value));
          }}
        />
      )}
    </Field>
  );
}

/** Feet must be a whole number; inches 0 to 11.9 (blank counts as 0). NaN if invalid. */
export function parseFtIn(ft: string, inch: string): number {
  const feet = toNum(ft);
  const inches = inch.trim() === "" ? 0 : toNum(inch);
  if (!Number.isInteger(feet) || Number.isNaN(inches) || inches < 0 || inches >= 12)
    return Number.NaN;
  return ftInToCm(feet, inches);
}

function ImperialHeight({ cm, onChange, error }: HeightProps) {
  const errorId = useId();
  const [ft, setFt] = useState(() => (Number.isNaN(cm) ? "" : String(cmToFtIn(cm, 1).ft)));
  const [inch, setInch] = useState(() => (Number.isNaN(cm) ? "" : String(cmToFtIn(cm, 1).in)));
  const update = (f: string, i: string) => {
    setFt(f);
    setInch(i);
    onChange(parseFtIn(f, i));
  };
  const invalid = error ? true : undefined;
  const describedBy = error ? errorId : undefined;
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-fg">Height</legend>
      <div className="flex gap-2">
        <label className="flex flex-1 items-center gap-1.5 text-sm text-fg-muted">
          <Input
            type="number"
            inputMode="numeric"
            min={3}
            max={8}
            step="1"
            aria-label="Height, feet"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            value={ft}
            onChange={(e) => update(e.target.value, inch)}
          />
          ft
        </label>
        <label className="flex flex-1 items-center gap-1.5 text-sm text-fg-muted">
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            max={11.9}
            step="0.1"
            aria-label="Height, inches"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            value={inch}
            onChange={(e) => update(ft, e.target.value)}
          />
          in
        </label>
      </div>
      {error ? (
        <p id={errorId} className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

interface WeightProps {
  kg: number;
  units: UnitSystem;
  onChange: (kg: number) => void;
  error?: string;
}

/**
 * Body weight in kg or lb (one decimal); always reports kilograms. Remounts
 * on a unit change so the typed value is converted, not cleared.
 */
export function WeightInput(props: WeightProps) {
  return <WeightField key={props.units} {...props} />;
}

function WeightField({ kg, units, onChange, error }: WeightProps) {
  const imperial = units === "imperial";
  const [text, setText] = useState(() =>
    Number.isNaN(kg) ? "" : String(imperial ? kgToLb(kg) : round1(kg)),
  );
  return (
    <Field label={imperial ? "Weight (lb)" : "Weight (kg)"} error={error}>
      {(p) => (
        <Input
          {...p}
          type="number"
          inputMode="decimal"
          step="0.1"
          min={imperial ? 66.2 : 30}
          max={imperial ? 661.3 : 300}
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
