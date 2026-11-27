"use client";

import { Scale, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { dailyWeights, weightChange } from "@/lib/nutrition/weight";
import { formatWeight, kgToLb, lbToKg } from "@/lib/units";
import { relativeDayLabel } from "@/lib/utils/date";
import { useBodyStore } from "@/stores/body-store";
import { useSettingsStore } from "@/stores/settings-store";

const W = 600;
const H = 160;
const PAD = { top: 12, right: 12, bottom: 22, left: 40 };

function WeightChart({
  points,
  imperial,
}: {
  points: { day: string; kg: number }[];
  imperial: boolean;
}) {
  const values = points.map((p) => (imperial ? kgToLb(p.kg) : p.kg));
  const min = Math.floor(Math.min(...values) - 1);
  const max = Math.ceil(Math.max(...values) + 1);
  const x = (i: number) =>
    PAD.left + (points.length === 1 ? 0.5 : i / (points.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) =>
    PAD.top + (1 - (v - min) / (max - min || 1)) * (H - PAD.top - PAD.bottom);
  const path = values
    .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join("");
  const unit = imperial ? "lb" : "kg";
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Weight trend: ${points.map((p, i) => `${p.day} ${values[i]} ${unit}`).join(", ")}`}
    >
      {[min, max].map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" />
          <text
            x={PAD.left - 6}
            y={y(t)}
            dy="0.32em"
            textAnchor="end"
            fontSize="11"
            fill="var(--fg-subtle)"
          >
            {t}
          </text>
        </g>
      ))}
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinejoin="round" />
      {values.map((v, i) => (
        <circle key={points[i]?.day} cx={x(i)} cy={y(v)} r={3.5} fill="var(--accent)" />
      ))}
      <text x={PAD.left} y={H - 6} fontSize="11" fill="var(--fg-muted)">
        {points[0]?.day}
      </text>
      <text x={W - PAD.right} y={H - 6} fontSize="11" textAnchor="end" fill="var(--fg-muted)">
        {points[points.length - 1]?.day}
      </text>
    </svg>
  );
}

/** Weight log: entries update the profile weight and so the daily targets. */
export function WeightCard({ day }: { day: string }) {
  const weights = useBodyStore((s) => s.weights);
  const loaded = useBodyStore((s) => s.weightsLoaded);
  const loadWeights = useBodyStore((s) => s.loadWeights);
  const addWeight = useBodyStore((s) => s.addWeight);
  const removeWeight = useBodyStore((s) => s.removeWeight);
  const units = useSettingsStore((s) => s.units);
  const imperial = units === "imperial";
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loaded) void loadWeights();
  }, [loaded, loadWeights]);

  const points = dailyWeights(weights).slice(-60);
  const change = weightChange(weights);
  const recent = [...weights].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 5);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(value);
    const kg = imperial ? lbToKg(n) : n;
    if (!value || !Number.isFinite(kg) || kg < 30 || kg > 300) {
      setError(
        imperial
          ? "Enter a weight between 66 and 661 lb."
          : "Enter a weight between 30 and 300 kg.",
      );
      return;
    }
    setError(null);
    try {
      await addWeight(day, kg);
      setValue("");
      toast.success(`Logged ${formatWeight(kg, units)} for ${relativeDayLabel(day).toLowerCase()}`);
    } catch {
      toast.error("Couldn't save the weight.");
    }
  };

  return (
    <Card>
      <CardHeader
        icon={<Scale className="size-5" aria-hidden="true" />}
        title="Weight"
        description={
          change === null
            ? "Log your weight to see a trend. Your targets update automatically."
            : `${change > 0 ? "+" : change < 0 ? "−" : "±"}${formatWeight(Math.abs(change), units)} since ${points[0]?.day}`
        }
      />
      <form onSubmit={submit} noValidate className="mb-4 flex items-end gap-2">
        <Field
          label={`Weight (${imperial ? "lb" : "kg"}) for ${relativeDayLabel(day)}`}
          error={error ?? undefined}
          className="flex-1"
        >
          {(p) => (
            <Input
              {...p}
              type="number"
              inputMode="decimal"
              step="0.1"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" variant="secondary" className="h-11">
          Log
        </Button>
      </form>
      {points.length ? <WeightChart points={points} imperial={imperial} /> : null}
      {recent.length ? (
        <ul className="mt-3 divide-y divide-border text-sm" aria-label="Recent weigh-ins">
          {recent.map((w) => (
            <li key={w.id} className="flex items-center justify-between gap-2 py-1.5">
              <span className="text-fg-muted">{relativeDayLabel(w.day)}</span>
              <span className="flex items-center gap-2">
                <span className="font-medium text-fg tabular-nums">
                  {formatWeight(w.kg, units)}
                </span>
                <button
                  type="button"
                  onClick={() => void removeWeight(w.id)}
                  aria-label={`Delete weight entry for ${w.day}`}
                  className="inline-flex size-8 items-center justify-center rounded-lg text-fg-subtle hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
