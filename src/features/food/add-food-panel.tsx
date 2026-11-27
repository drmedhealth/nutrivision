"use client";

import { useState } from "react";
import { Segmented } from "@/components/ui/controls";
import type { FoodItem } from "@/lib/schemas";
import { BarcodeLookup } from "./barcode-lookup";
import { FoodSearch } from "./food-search";
import { ManualFoodForm, prefillFromCandidate, type ManualPrefill } from "./manual-food-form";

type Source = "manual" | "search" | "barcode";

/**
 * Add a food item by hand, from an Open Food Facts search, or by barcode.
 * Database matches prefill the manual form so values can be checked first.
 */
export function AddFoodPanel({ onAdd }: { onAdd: (item: FoodItem) => void }) {
  const [source, setSource] = useState<Source>("search");
  const [prefill, setPrefill] = useState<ManualPrefill | null>(null);
  const [formKey, setFormKey] = useState(0);

  const review = (p: ManualPrefill) => {
    setPrefill(p);
    setFormKey((k) => k + 1);
    setSource("manual");
  };

  return (
    <div className="space-y-4">
      <Segmented<Source>
        label="How to add food"
        className="w-full"
        value={source}
        onChange={setSource}
        options={[
          { value: "search", label: "Search" },
          { value: "barcode", label: "Barcode" },
          { value: "manual", label: "Manual" },
        ]}
      />
      {source === "search" ? (
        <FoodSearch onPick={(c) => review(prefillFromCandidate(c))} />
      ) : source === "barcode" ? (
        <BarcodeLookup onFound={(c) => review(prefillFromCandidate(c))} />
      ) : (
        <ManualFoodForm
          key={formKey}
          prefill={prefill}
          onAdd={(item) => {
            onAdd(item);
            setPrefill(null);
            setFormKey((k) => k + 1);
          }}
        />
      )}
      <p className="text-xs text-fg-subtle">
        Food data from{" "}
        <a
          href="https://world.openfoodfacts.org"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          Open Food Facts
        </a>{" "}
        (ODbL).
      </p>
    </div>
  );
}
