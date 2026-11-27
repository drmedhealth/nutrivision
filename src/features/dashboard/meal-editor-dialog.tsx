"use client";

import { Check, PencilLine, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { ItemsEditor, type ItemPatch } from "@/features/analyze/items-editor";
import { AddFoodPanel } from "@/features/food/add-food-panel";
import { MEAL_TYPE_LABELS } from "@/lib/nutrition/labels";
import { activeItems } from "@/lib/nutrition/scoring";
import { sumItems } from "@/lib/nutrition/totals";
import { MEAL_TYPES, type FoodItem, type Meal, type MealType } from "@/lib/schemas";
import { fromDateTimeLocal, toDateTimeLocal, toDayKey } from "@/lib/utils/date";
import { useFavoritesStore } from "@/stores/favorites-store";
import { useLogStore } from "@/stores/log-store";

/** Apply edits to a stored meal. Pure; exported for tests. */
export function applyMealEdits(
  meal: Meal,
  edits: { name: string; mealType: MealType; eatenAt: Date; items: FoodItem[] },
): Meal {
  const items = activeItems(edits.items);
  return {
    ...meal,
    name: edits.name.trim() || items[0]?.name || "Meal",
    mealType: edits.mealType,
    createdAt: edits.eatenAt.toISOString(),
    day: toDayKey(edits.eatenAt),
    items,
  };
}

function EditorBody({ meal, onClose }: { meal: Meal; onClose: () => void }) {
  const saveMeal = useLogStore((s) => s.saveMeal);
  const addFavorite = useFavoritesStore((s) => s.addFromMeal);
  const [name, setName] = useState(meal.name);
  const [mealType, setMealType] = useState<MealType>(meal.mealType);
  const [when, setWhen] = useState(() => toDateTimeLocal(new Date(meal.createdAt)));
  const [items, setItems] = useState<FoodItem[]>(meal.items);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const eatenAt = fromDateTimeLocal(when);
  const counted = activeItems(items);
  const kcal = useMemo(() => Math.round(sumItems(counted).calories), [counted]);

  const update = (id: string, patch: ItemPatch) =>
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const save = async () => {
    if (!eatenAt || !counted.length) return;
    setSaving(true);
    const before = meal;
    const after = applyMealEdits(meal, { name, mealType, eatenAt, items });
    try {
      await saveMeal(after);
      toast.success("Meal updated", {
        action: { label: "Undo", onClick: () => void saveMeal(before) },
      });
      onClose();
    } catch {
      toast.error("Couldn't save the changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Meal name" className="sm:col-span-2">
          {(p) => (
            <Input {...p} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          )}
        </Field>
        <Field label="Meal type">
          {(p) => (
            <Select
              {...p}
              value={mealType}
              onChange={(e) => setMealType(e.target.value as MealType)}
            >
              {MEAL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {MEAL_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Date & time" error={eatenAt ? undefined : "Pick a date and time."}>
          {(p) => (
            <Input
              {...p}
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          )}
        </Field>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-fg">
          Items <span className="font-normal text-fg-muted">· {kcal} kcal</span>
        </p>
        <ItemsEditor
          items={items}
          onUpdate={update}
          onRemove={(id) => setItems((list) => list.filter((i) => i.id !== id))}
        />
      </div>
      {adding ? (
        <AddFoodPanel onAdd={(item) => setItems((list) => [...list, item])} />
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
          <PencilLine className="size-4" aria-hidden="true" /> Add an item
        </Button>
      )}
      <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
        <Button
          variant="ghost"
          size="sm"
          disabled={!counted.length}
          onClick={() =>
            void addFavorite(
              applyMealEdits(meal, { name, mealType, eatenAt: eatenAt ?? new Date(), items }),
            )
          }
        >
          <Star className="size-4" aria-hidden="true" /> Save as favorite
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={!eatenAt || !counted.length}>
            <Check className="size-4" aria-hidden="true" /> Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Open a saved meal to change its items, portions, type, date or time. */
export function MealEditorDialog({ meal, onClose }: { meal: Meal | null; onClose: () => void }) {
  return (
    <Dialog
      open={meal !== null}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="Edit meal"
      className="w-[min(96vw,44rem)]"
    >
      {meal ? <EditorBody key={meal.id} meal={meal} onClose={onClose} /> : null}
    </Dialog>
  );
}
