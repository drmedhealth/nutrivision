"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/misc";
import { itemNutrients } from "@/lib/nutrition/totals";
import type { FoodItem } from "@/lib/schemas";
import { haptic } from "@/lib/utils/haptics";
import { useAnalysisStore } from "@/stores/analysis-store";

const STEP = 10;

function confidenceTone(c: number) {
  if (c >= 0.8) return "success" as const;
  if (c >= 0.6) return "warning" as const;
  return "danger" as const;
}

function ItemRow({ item }: { item: FoodItem }) {
  const updateItem = useAnalysisStore((s) => s.updateItem);
  const removeItem = useAnalysisStore((s) => s.removeItem);
  const n = itemNutrients(item);
  const setPortion = (g: number) =>
    updateItem(item.id, { portionG: Math.max(0, Math.min(5000, Math.round(g))) });

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24 }}
      className="rounded-2xl border border-border bg-surface-solid p-3"
    >
      <div className="flex items-start gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Food name</span>
          <input
            value={item.name}
            maxLength={80}
            onChange={(e) => updateItem(item.id, { name: e.target.value })}
            className="w-full rounded-lg bg-transparent px-1 py-0.5 font-medium text-fg outline-none focus-visible:bg-surface-2"
          />
        </label>
        <Badge tone={confidenceTone(item.confidence)}>
          {Math.round(item.confidence * 100)}% sure
        </Badge>
        <button
          type="button"
          onClick={() => {
            haptic([6, 30, 6]);
            removeItem(item.id);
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
            onClick={() => setPortion(item.portionG - STEP)}
            aria-label="Decrease portion by 10 grams"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border-strong hover:bg-surface-2"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <label className="flex items-center gap-1">
            <span className="sr-only">Portion in grams</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={5000}
              step={5}
              value={item.portionG}
              onChange={(e) => setPortion(Number(e.target.value) || 0)}
              className="h-8 w-20 rounded-lg border border-border-strong bg-surface-solid px-2 text-right text-fg tabular-nums"
            />
            <span className="text-sm text-fg-muted">g</span>
          </label>
          <button
            type="button"
            onClick={() => setPortion(item.portionG + STEP)}
            aria-label="Increase portion by 10 grams"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border-strong hover:bg-surface-2"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        <p className="text-xs text-fg-muted tabular-nums">
          <span className="font-semibold text-fg">{Math.round(n.calories)} kcal</span> · P{" "}
          {Math.round(n.protein_g)} · C {Math.round(n.carbs_g)} · F {Math.round(n.fat_g)}
        </p>
      </div>
    </motion.li>
  );
}

export function ItemsEditor({ items }: { items: FoodItem[] }) {
  if (!items.length) {
    return <p className="py-4 text-center text-sm text-fg-muted">No items. Try another photo.</p>;
  }
  return (
    <ul className="space-y-2" aria-label="Detected food items">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <ItemRow key={item.id} item={item} />
        ))}
      </AnimatePresence>
    </ul>
  );
}
