"use client";

import { Plus, Star, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { Card, CardHeader } from "@/components/ui/card";
import { MEAL_TYPE_LABELS } from "@/lib/nutrition/labels";
import { sumItems } from "@/lib/nutrition/totals";
import { dayStart, toDayKey } from "@/lib/utils/date";
import { repeatMeal, useFavoritesStore } from "@/stores/favorites-store";
import { useLogStore } from "@/stores/log-store";

/** When logging to a past day, use noon of that day; for today, use now. */
function timeFor(day: string): Date {
  if (day === toDayKey()) return new Date();
  const d = dayStart(day);
  d.setHours(12, 0, 0, 0);
  return d;
}

export function FavoritesCard({ day }: { day: string }) {
  const favorites = useFavoritesStore((s) => s.favorites);
  const loaded = useFavoritesStore((s) => s.loaded);
  const load = useFavoritesStore((s) => s.load);
  const remove = useFavoritesStore((s) => s.remove);
  const saveMeal = useLogStore((s) => s.saveMeal);
  const removeMeal = useLogStore((s) => s.removeMeal);

  useEffect(() => {
    if (!loaded) void load();
  }, [loaded, load]);

  return (
    <Card>
      <CardHeader
        icon={<Star className="size-5" aria-hidden="true" />}
        title="Favorites"
        description="One tap to log a meal you eat often."
      />
      {favorites.length === 0 ? (
        <p className="text-sm text-fg-muted">
          Use the star on a logged meal (or “Save as favorite” when editing one) to add it here.
        </p>
      ) : (
        <ul className="space-y-1.5" aria-label="Favorite meals">
          {favorites.map((f) => {
            const kcal = Math.round(sumItems(f.items).calories);
            return (
              <li key={f.id} className="flex items-center gap-2 rounded-xl bg-surface-2 p-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{f.name}</p>
                  <p className="text-xs text-fg-muted">
                    {MEAL_TYPE_LABELS[f.mealType]} · {kcal} kcal
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const meal = repeatMeal(f, timeFor(day));
                    try {
                      await saveMeal(meal);
                      toast.success(`Logged “${f.name}”`, {
                        action: { label: "Undo", onClick: () => void removeMeal(meal.id) },
                      });
                    } catch {
                      toast.error("Couldn't log that meal.");
                    }
                  }}
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-accent px-3 text-sm font-medium text-accent-fg"
                  aria-label={`Log ${f.name}`}
                >
                  <Plus className="size-4" aria-hidden="true" /> Log
                </button>
                <button
                  type="button"
                  onClick={() => void remove(f.id)}
                  aria-label={`Remove ${f.name} from favorites`}
                  className="inline-flex size-9 items-center justify-center rounded-xl text-fg-subtle hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
