"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/misc";
import { itemNutrients } from "@/lib/nutrition/totals";
import type { FoodItem } from "@/lib/schemas";
import {
  portionFromDisplay,
  portionStep,
  portionToDisplay,
  portionUnit,
  type UnitSystem,
} from "@/lib/units";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";
import { useSettingsStore } from "@/stores/settings-store";

export type ItemPatch = Partial<Pick<FoodItem, "name" | "portionG">>;

const clampPortion = (g: number) => Math.max(0, Math.min(5000, Math.round(g)));

function confidenceTone(c: number) {
  if (c >= 0.8) return "success" as const;
  if (c >= 0.6) return "warning" as const;
  return "danger" as const;
}

function ItemRow({
  item,
  units,
  onUpdate,
  onRemove,
}: {
  item: FoodItem;
  units: UnitSystem;
  onUpdate: (id: string, patch: ItemPatch) => void;
  onRemove: (id: string) => void;
}) {
  const n = itemNutrients(item);
  const unit = portionUnit(units);
  const unitName = unit === "g" ? "grams" : "ounces";
  const step = portionStep(units);
  const shown = portionToDisplay(item.portionG, units);
  const setPortion = (g: number) => onUpdate(item.id, { portionG: clampPortion(g) });
  const zero = item.portionG <= 0;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24 }}
      className={cn(
        "rounded-2xl border bg-surface-solid p-3",
        zero ? "border-dashed border-border-strong" : "border-border",
      )}
    >
      <div className="flex items-start gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Food name</span>
          <input
            value={item.name}
            maxLength={80}
            onChange={(e) => onUpdate(item.id, { name: e.target.value })}
            className="w-full rounded-lg bg-transparent px-1 py-0.5 font-medium text-fg outline-none focus-visible:bg-surface-2"
          />
        </label>
        {item.confidence < 1 ? (
          <Badge tone={confidenceTone(item.confidence)}>
            {Math.round(item.confidence * 100)}% sure
          </Badge>
        ) : null}
        <button
          type="button"
          onClick={() => {
            haptic([6, 30, 6]);
            onRemove(item.id);
          }}
          aria-label={`Remove ${item.name}`}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-fg-subtle hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex items-center gap-1"
          role="group"
          aria-label={`Portion of ${item.name}`}
        >
          <button
            type="button"
            onClick={() => setPortion(portionFromDisplay(shown - step, units))}
            aria-label={`Decrease portion by ${step} ${unitName}`}
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border-strong hover:bg-surface-2"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <label className="flex items-center gap-1">
            <span className="sr-only">Portion in {unitName}</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={unit === "g" ? 5000 : 176}
              step={unit === "g" ? 5 : 0.5}
              value={shown}
              onChange={(e) => setPortion(portionFromDisplay(Number(e.target.value) || 0, units))}
              className="h-8 w-20 rounded-lg border border-border-strong bg-surface-solid px-2 text-right text-fg tabular-nums"
            />
            <span className="text-sm text-fg-muted">{unit}</span>
          </label>
          <button
            type="button"
            onClick={() => setPortion(portionFromDisplay(shown + step, units))}
            aria-label={`Increase portion by ${step} ${unitName}`}
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border-strong hover:bg-surface-2"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        {zero ? (
          <p className="text-xs text-fg-muted">Not counted at 0 {unit}</p>
        ) : (
          <p className="text-xs text-fg-muted tabular-nums">
            <span className="font-semibold text-fg">{Math.round(n.calories)} kcal</span> · P{" "}
            {Math.round(n.protein_g)} · C {Math.round(n.carbs_g)} · F {Math.round(n.fat_g)}
          </p>
        )}
      </div>
    </motion.li>
  );
}

/** Editable list of food items. Items at 0 g stay visible but are not counted or saved. */
export function ItemsEditor({
  items,
  onUpdate,
  onRemove,
  emptyText = "No items yet. Add one below.",
}: {
  items: FoodItem[];
  onUpdate: (id: string, patch: ItemPatch) => void;
  onRemove: (id: string) => void;
  emptyText?: string;
}) {
  const units = useSettingsStore((s) => s.units);
  if (!items.length) {
    return <p className="py-4 text-center text-sm text-fg-muted">{emptyText}</p>;
  }
  return (
    <ul className="space-y-2" aria-label="Food items">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            units={units}
            onUpdate={onUpdate}
            onRemove={onRemove}
          />
        ))}
      </AnimatePresence>
    </ul>
  );
}
