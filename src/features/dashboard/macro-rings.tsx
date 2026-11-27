import { ProgressRing } from "@/components/ui/progress-ring";
import type { DailyTargets, Nutrients } from "@/lib/schemas";

export function MacroRings({ totals, targets }: { totals: Nutrients; targets: DailyTargets }) {
  const rings = [
    {
      label: "Calories",
      value: totals.calories,
      max: targets.calories,
      unit: "kcal",
      color: "var(--accent)",
      warnOver: true,
    },
    {
      label: "Protein",
      value: totals.protein_g,
      max: targets.protein_g,
      unit: "g",
      color: "var(--protein)",
    },
    {
      label: "Carbs",
      value: totals.carbs_g,
      max: targets.carbs_g,
      unit: "g",
      color: "var(--carbs)",
    },
    { label: "Fat", value: totals.fat_g, max: targets.fat_g, unit: "g", color: "var(--fat)" },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {rings.map((r) => (
        <ProgressRing
          key={r.label}
          label={r.label}
          value={r.value}
          max={r.max}
          color={r.color}
          warnOver={r.warnOver}
          size={104}
          valueLabel={Math.round(r.value).toLocaleString()}
          sublabel={`of ${Math.round(r.max).toLocaleString()} ${r.unit}`}
        />
      ))}
    </div>
  );
}
