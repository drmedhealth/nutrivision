"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Repeat2, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/misc";
import { GRADE_TONE, scoreText } from "@/lib/nutrition/grade-display";
import { MEAL_TYPE_LABELS } from "@/lib/nutrition/labels";
import { scoreMeal } from "@/lib/nutrition/scoring";
import { sumItems } from "@/lib/nutrition/totals";
import type { DailyTargets, Meal, Profile } from "@/lib/schemas";
import { formatTime } from "@/lib/utils/date";
import { repeatMeal, useFavoritesStore } from "@/stores/favorites-store";
import { useLogStore } from "@/stores/log-store";
import { MealEditorDialog } from "./meal-editor-dialog";

const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-fg-subtle hover:bg-surface-2 hover:text-fg";

export function MealList({
  meals,
  profile,
  targets,
  label = "Meals",
}: {
  meals: Meal[];
  profile: Profile;
  targets: DailyTargets;
  label?: string;
}) {
  const removeMeal = useLogStore((s) => s.removeMeal);
  const saveMeal = useLogStore((s) => s.saveMeal);
  const addFavorite = useFavoritesStore((s) => s.addFromMeal);
  const [editing, setEditing] = useState<Meal | null>(null);

  const remove = async (meal: Meal) => {
    try {
      await removeMeal(meal.id);
      toast("Meal deleted", { action: { label: "Undo", onClick: () => void saveMeal(meal) } });
    } catch {
      toast.error("Couldn't delete that meal.");
    }
  };

  const logAgain = async (meal: Meal) => {
    const copy = repeatMeal(meal);
    try {
      await saveMeal(copy);
      toast.success(`Logged “${meal.name}” again for now`, {
        action: { label: "Undo", onClick: () => void removeMeal(copy.id) },
      });
    } catch {
      toast.error("Couldn't log that meal.");
    }
  };

  return (
    <>
      <ul className="space-y-2" aria-label={label}>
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
                className="flex items-center gap-2 rounded-2xl border border-border bg-surface-solid p-2 sm:gap-3 sm:p-3"
              >
                <button
                  type="button"
                  onClick={() => setEditing(meal)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left"
                  aria-label={`Edit ${meal.name}`}
                >
                  {meal.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element -- local thumbnail data URL
                    <img
                      src={meal.thumbnail}
                      alt=""
                      className="size-12 shrink-0 rounded-xl object-cover sm:size-14"
                    />
                  ) : (
                    <span
                      className="size-12 shrink-0 rounded-xl bg-surface-2 sm:size-14"
                      aria-hidden="true"
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-fg">{meal.name}</span>
                    <span className="block text-xs text-fg-muted">
                      {MEAL_TYPE_LABELS[meal.mealType]} · {formatTime(meal.createdAt)} ·{" "}
                      <span className="tabular-nums">
                        {Math.round(t.calories)} kcal · P {Math.round(t.protein_g)} · C{" "}
                        {Math.round(t.carbs_g)} · F {Math.round(t.fat_g)}
                      </span>
                    </span>
                  </span>
                  <Badge tone={GRADE_TONE[score.grade]}>
                    <span className="sr-only">Score </span>
                    {scoreText(score)}
                  </Badge>
                </button>
                <button
                  type="button"
                  onClick={() => void logAgain(meal)}
                  aria-label={`Log ${meal.name} again`}
                  title="Log again"
                  className={iconButton}
                >
                  <Repeat2 className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void addFavorite(meal)}
                  aria-label={`Save ${meal.name} as a favorite`}
                  title="Save as favorite"
                  className={`${iconButton} hidden sm:inline-flex`}
                >
                  <Star className="size-4" aria-hidden="true" />
                </button>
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
      <MealEditorDialog meal={editing} onClose={() => setEditing(null)} />
    </>
  );
}
