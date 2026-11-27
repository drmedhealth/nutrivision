import { Target } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import type { DailyTargets } from "@/lib/schemas";

export function TargetsCard({ targets }: { targets: DailyTargets }) {
  const rows: [string, string][] = [
    ["Calories", `${targets.calories.toLocaleString()} kcal`],
    ["Protein", `${targets.protein_g} g`],
    ["Carbs", `${targets.carbs_g} g`],
    ["Fat", `${targets.fat_g} g`],
    ["Fiber", `≥ ${targets.fiber_g} g`],
    ["Sugar", `≤ ${targets.sugar_g_max} g`],
    ["Sat. fat", `≤ ${targets.saturated_fat_g_max} g`],
    ["Sodium", `≤ ${targets.sodium_mg_max.toLocaleString()} mg`],
    [
      "Potassium",
      `${targets.potassiumIsLimit ? "≤" : "~"} ${targets.potassium_mg.toLocaleString()} mg`,
    ],
  ];
  if (targets.phosphorus_mg_max) rows.push(["Phosphorus", `≤ ${targets.phosphorus_mg_max} mg`]);

  return (
    <Card>
      <CardHeader
        icon={<Target className="size-5" aria-hidden="true" />}
        title="Your daily targets"
        description={`Mifflin-St Jeor BMR ${targets.bmr} kcal · TDEE ${targets.tdee} kcal`}
      />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2 border-b border-border py-1.5">
            <dt className="text-fg-muted">{k}</dt>
            <dd className="font-medium text-fg tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {targets.notes.length ? (
        <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-fg-muted">
          {targets.notes.map((n) => (
            <li key={n} className="flex gap-2">
              <span
                aria-hidden="true"
                className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent-2"
              />
              {n}
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
