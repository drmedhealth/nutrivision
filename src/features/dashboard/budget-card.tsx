import { Wallet } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { DailyTargets, Nutrients } from "@/lib/schemas";

interface Row {
  label: string;
  value: number;
  target: number;
  unit: string;
  /** "limit" = stay under; "goal" = reach at least. */
  kind: "limit" | "goal";
}

function BudgetRow({ row }: { row: Row }) {
  const pct = row.target > 0 ? Math.min(100, (row.value / row.target) * 100) : 0;
  const over = row.kind === "limit" && row.value > row.target;
  const remaining = row.target - row.value;
  const status =
    row.kind === "limit"
      ? over
        ? `${Math.round(-remaining).toLocaleString()} ${row.unit} over`
        : `${Math.round(remaining).toLocaleString()} ${row.unit} left`
      : remaining > 0
        ? `${Math.round(remaining).toLocaleString()} ${row.unit} to go`
        : "Goal reached";
  return (
    <li>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-fg">{row.label}</span>
        <span className={cn("tabular-nums", over ? "font-medium text-danger" : "text-fg-muted")}>
          {status}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-label={row.label}
        aria-valuemin={0}
        aria-valuemax={Math.round(row.target)}
        aria-valuenow={Math.round(row.value)}
        aria-valuetext={`${Math.round(row.value)} of ${Math.round(row.target)} ${row.unit}`}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-700",
            over ? "bg-danger" : row.kind === "goal" ? "bg-accent" : "bg-accent-2",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </li>
  );
}

/** Remaining budget vs Mifflin-St Jeor-derived targets. */
export function BudgetCard({
  totals,
  targets,
  label = "Today",
}: {
  totals: Nutrients;
  targets: DailyTargets;
  label?: string;
}) {
  const rows: Row[] = [
    {
      label: "Calories",
      value: totals.calories,
      target: targets.calories,
      unit: "kcal",
      kind: "limit",
    },
    {
      label: "Protein",
      value: totals.protein_g,
      target: targets.protein_g,
      unit: "g",
      kind: targets.phosphorus_mg_max ? "limit" : "goal",
    },
    { label: "Fiber", value: totals.fiber_g, target: targets.fiber_g, unit: "g", kind: "goal" },
    {
      label: "Sugar",
      value: totals.sugar_g,
      target: targets.sugar_g_max,
      unit: "g",
      kind: "limit",
    },
    {
      label: "Saturated fat",
      value: totals.saturated_fat_g,
      target: targets.saturated_fat_g_max,
      unit: "g",
      kind: "limit",
    },
    {
      label: "Sodium",
      value: totals.sodium_mg,
      target: targets.sodium_mg_max,
      unit: "mg",
      kind: "limit",
    },
    {
      label: "Potassium",
      value: totals.potassium_mg,
      target: targets.potassium_mg,
      unit: "mg",
      kind: targets.potassiumIsLimit ? "limit" : "goal",
    },
  ];
  if (targets.phosphorus_mg_max) {
    rows.push({
      label: "Phosphorus",
      value: totals.phosphorus_mg,
      target: targets.phosphorus_mg_max,
      unit: "mg",
      kind: "limit",
    });
  }
  return (
    <Card>
      <CardHeader
        icon={<Wallet className="size-5" aria-hidden="true" />}
        title="Remaining budget"
        description={`${label} vs your targets`}
      />
      <ul className="space-y-3.5">
        {rows.map((r) => (
          <BudgetRow key={r.label} row={r} />
        ))}
      </ul>
    </Card>
  );
}
