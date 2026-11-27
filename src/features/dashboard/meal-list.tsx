"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/misc";
import { MEAL_TYPE_LABELS } from "@/lib/nutrition/labels";
import { scoreMeal } from "@/lib/nutrition/scoring";
import { sumItems } from "@/lib/nutrition/totals";
import type { DailyTargets, Meal, Profile } from "@/lib/schemas";
import { formatTime } from "@/lib/utils/date";
import { useLogStore } from "@/stores/log-store";

const GRADE_TONE = {
  excellent: "success",
  good: "accent",
  fair: "warning",
  poor: "danger",
} as const;

export function MealList({
  meals,
  profile,
  targets,
}: {
  meals: Meal[];
  profile: Profile;
  targets: DailyTargets;
}) {
  const removeMeal = useLogStore((s) => s.removeMeal);
  const saveMeal = useLogStore((s) => s.saveMeal);

  const remove = async (meal: Meal) => {
    try {
      await removeMeal(meal.id);
      toast("Meal deleted", { action: { label: "Undo", onClick: () => void saveMeal(meal) } });
    } catch {
      toast.error("Couldn't delete that meal.");
    }
  };

  return (
    <ul className="space-y-2" aria-label="Today's meals">
      <AnimatePresence initial={false}>
        {meals.map((meal) => {
          const t = sumItems(meal.items);
          const score = scoreMeal(meal.items, profile, targets, meal.aiSwaps);
          return (
            <motion.li
              key={meal.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-surface-solid p-3"
            >
              {meal.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element -- local thumbnail data URL
                <img
                  src={meal.thumbnail}
                  alt=""
                  className="size-14 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="size-14 shrink-0 rounded-xl bg-surface-2" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-fg">{meal.name}</p>
                <p className="text-xs text-fg-muted">
                  {MEAL_TYPE_LABELS[meal.mealType]} · {formatTime(meal.createdAt)} ·{" "}
                  <span className="tabular-nums">
                    {Math.round(t.calories)} kcal · P {Math.round(t.protein_g)} · C{" "}
                    {Math.round(t.carbs_g)} · F {Math.round(t.fat_g)}
                  </span>
                </p>
              </div>
              <Badge tone={GRADE_TONE[score.grade]}>
                <span className="sr-only">Score </span>
                {score.score}
              </Badge>
              <button
                type="button"
                onClick={() => void remove(meal)}
                aria-label={`Delete ${meal.name}`}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-fg-subtle hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
