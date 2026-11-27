"use client";

import { motion } from "framer-motion";
import { Camera, Check, PencilLine, RotateCcw, SearchX, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { HydrationGate } from "@/components/layout/hydration-gate";
import { LazyNutrientBurst } from "@/components/three/lazy-scenes";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Disclaimer } from "@/components/ui/disclaimer";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Spinner } from "@/components/ui/spinner";
import { AddFoodPanel } from "@/features/food/add-food-panel";
import { DefaultProfileNotice } from "@/features/profile/default-profile-notice";
import { useTargets } from "@/features/profile/use-targets";
import { MEAL_TYPE_LABELS } from "@/lib/nutrition/labels";
import { activeItems, scoreMeal } from "@/lib/nutrition/scoring";
import { sumItems } from "@/lib/nutrition/totals";
import { MEAL_TYPES, type Meal, type MealType } from "@/lib/schemas";
import { fromDateTimeLocal, relativeDayLabel, toDateTimeLocal, toDayKey } from "@/lib/utils/date";
import { haptic } from "@/lib/utils/haptics";
import { createId } from "@/lib/utils/id";
import { useAnalysisStore, type AnalysisDraft } from "@/stores/analysis-store";
import { useLogStore } from "@/stores/log-store";
import { useProfileStore } from "@/stores/profile-store";
import { CapturePanel } from "./capture-panel";
import { ItemsEditor } from "./items-editor";
import { NutrientPanel } from "./nutrient-panel";
import { SafetyAlerts } from "./safety-alerts";
import { ScoreCard } from "./score-card";
import { useAnalyze } from "./use-analyze";

function Analyzing({ image, onCancel }: { image: string | null; onCancel: () => void }) {
  return (
    <Card className="overflow-hidden p-0 sm:p-0" aria-busy="true">
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- local data URL preview
          <img
            src={image}
            alt="Your meal photo being analyzed"
            className="size-full object-cover opacity-70"
          />
        ) : (
          <Skeleton className="size-full rounded-none" />
        )}
        <motion.div
          aria-hidden="true"
          className="absolute inset-x-0 h-1 bg-accent shadow-[0_0_24px_4px_var(--accent)]"
          initial={{ top: "0%" }}
          animate={{ top: ["0%", "100%", "0%"] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <div className="flex items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3" role="status">
          <Spinner className="size-5 text-accent" />
          <div>
            <p className="font-medium">Identifying foods &amp; estimating portions…</p>
            <p className="text-sm text-fg-muted">This usually takes 5–20 seconds.</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onCancel}>
          <X className="size-4" aria-hidden="true" /> Cancel
        </Button>
      </div>
    </Card>
  );
}

/** Build the meal that will be stored: 0 g items are dropped. Pure; exported for tests. */
export function mealFromDraft(draft: AnalysisDraft, eatenAt: Date, id = createId()): Meal {
  return {
    id,
    createdAt: eatenAt.toISOString(),
    day: toDayKey(eatenAt),
    mealType: draft.mealType,
    name: draft.name.trim() || activeItems(draft.items)[0]?.name || "Meal",
    items: activeItems(draft.items),
    overallConfidence: draft.overallConfidence,
    aiSwaps: draft.aiSwaps,
    notes: draft.notes,
    thumbnail: draft.thumbnail,
    source: draft.source,
  };
}

function SaveBar({ draft, onSaved }: { draft: AnalysisDraft; onSaved: () => void }) {
  const setMeta = useAnalysisStore((s) => s.setMeta);
  const saveMeal = useLogStore((s) => s.saveMeal);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [when, setWhen] = useState(() => toDateTimeLocal(new Date()));
  const [latest] = useState(() => toDateTimeLocal(new Date(Date.now() + 86_400_000)));
  const countable = activeItems(draft.items).length;
  const eatenAt = fromDateTimeLocal(when);

  const save = async () => {
    if (!countable || !eatenAt) return;
    setSaving(true);
    const meal = mealFromDraft(draft, eatenAt);
    try {
      await saveMeal(meal);
      haptic([10, 40, 10]);
      const label = relativeDayLabel(meal.day);
      toast.success(label === "Today" ? "Saved to today's log" : `Saved to ${label}`, {
        action: { label: "View log", onClick: () => router.push(`/dashboard/?day=${meal.day}`) },
      });
      onSaved();
    } catch {
      toast.error("Couldn't save. Browser storage may be full or disabled.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_160px_220px_auto] lg:items-end">
        <Field label="Meal name">
          {(p) => (
            <Input
              {...p}
              value={draft.name}
              maxLength={80}
              placeholder="e.g. Lunch bowl"
              onChange={(e) => setMeta({ name: e.target.value })}
            />
          )}
        </Field>
        <Field label="Meal type">
          {(p) => (
            <Select
              {...p}
              value={draft.mealType}
              onChange={(e) => setMeta({ mealType: e.target.value as MealType })}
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
              max={latest}
              onChange={(e) => setWhen(e.target.value)}
            />
          )}
        </Field>
        <Button
          size="lg"
          onClick={save}
          loading={saving}
          disabled={!countable || !eatenAt}
          aria-describedby={countable ? undefined : "save-hint"}
        >
          <Check className="size-5" aria-hidden="true" /> Save to log
        </Button>
      </div>
      {!countable ? (
        <p id="save-hint" className="mt-3 text-sm text-fg-muted">
          Add at least one item with a portion above 0 to save.
        </p>
      ) : null}
    </Card>
  );
}

function ItemsCard({ draft }: { draft: AnalysisDraft }) {
  const updateItem = useAnalysisStore((s) => s.updateItem);
  const removeItem = useAnalysisStore((s) => s.removeItem);
  const addItem = useAnalysisStore((s) => s.addItem);
  const [adding, setAdding] = useState(draft.items.length === 0);
  return (
    <Card>
      <CardHeader
        title="Items & portions"
        description="Edit names or portions. Totals and score update instantly."
      />
      <ItemsEditor
        items={draft.items}
        onUpdate={updateItem}
        onRemove={(id) => {
          const item = draft.items.find((i) => i.id === id);
          removeItem(id);
          if (item)
            toast(`Removed ${item.name}`, {
              action: { label: "Undo", onClick: () => addItem(item) },
            });
        }}
      />
      <div className="mt-4 border-t border-border pt-4">
        {adding ? (
          <AddFoodPanel
            onAdd={(item) => {
              addItem(item);
              toast.success(`Added ${item.name}`);
            }}
          />
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
            <PencilLine className="size-4" aria-hidden="true" /> Add an item
          </Button>
        )}
      </div>
    </Card>
  );
}

function NoFoodCard({ draft, onReset }: { draft: AnalysisDraft; onReset: () => void }) {
  const manual = draft.source === "manual";
  return (
    <Card className="flex flex-col items-center gap-3 text-center" role="status">
      {draft.imageDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- local data URL preview
        <img
          src={draft.imageDataUrl}
          alt="Your photo"
          className="size-24 rounded-2xl border border-border object-cover"
        />
      ) : (
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <SearchX className="size-7" aria-hidden="true" />
        </span>
      )}
      <div>
        <h2 className="text-lg font-semibold">
          {manual ? "Log a meal by hand" : "No food detected"}
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-fg-muted">
          {manual
            ? "Search Open Food Facts, scan a barcode or type the nutrition facts yourself."
            : "The model couldn't find food in this photo. Add items yourself below, or try a clearer, top-down photo."}
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onReset}>
        <Camera className="size-4" aria-hidden="true" />{" "}
        {manual ? "Use a photo instead" : "Retake photo"}
      </Button>
    </Card>
  );
}

function Result({
  draft,
  burstKey,
  onReset,
}: {
  draft: AnalysisDraft;
  burstKey: number;
  onReset: () => void;
}) {
  const profile = useProfileStore((s) => s.profile);
  const targets = useTargets();
  const counted = useMemo(() => activeItems(draft.items), [draft.items]);
  const totals = useMemo(() => sumItems(counted), [counted]);
  const score = useMemo(
    () => scoreMeal(draft.items, profile, targets, draft.aiSwaps),
    [draft.items, draft.aiSwaps, profile, targets],
  );
  const glycemicRelevant =
    profile.conditions.includes("type2_diabetes") || profile.conditions.includes("pcos");
  const empty = counted.length === 0;

  return (
    <div className="space-y-6">
      {empty ? null : <SafetyAlerts score={score} profile={profile} />}
      {empty ? (
        <NoFoodCard draft={draft} onReset={onReset} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="overflow-hidden p-0 sm:p-0">
            <div className="relative aspect-square w-full sm:aspect-[4/3]">
              <LazyNutrientBurst
                className="absolute inset-0"
                replayKey={burstKey}
                protein={totals.protein_g}
                carbs={totals.carbs_g}
                fat={totals.fat_g}
                fiber={totals.fiber_g}
              />
              {draft.imageDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- local data URL / static SVG
                <img
                  src={draft.imageDataUrl}
                  alt={`Photo of ${draft.name || "your meal"}`}
                  className="absolute top-3 left-3 size-20 rounded-2xl border-2 border-surface-solid object-cover shadow-lg sm:size-24"
                />
              ) : null}
              <ul
                className="absolute right-3 bottom-3 flex flex-wrap justify-end gap-1.5"
                aria-label="Legend"
              >
                {(
                  [
                    ["Protein", "var(--protein)"],
                    ["Carbs", "var(--carbs)"],
                    ["Fat", "var(--fat)"],
                    ["Fiber", "var(--fiber)"],
                  ] as const
                ).map(([label, color]) => (
                  <li
                    key={label}
                    className="glass flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs"
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ background: color }}
                    />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </Card>
          <Card>
            <CardHeader
              title={draft.name || "Your meal"}
              description={draft.notes || undefined}
              action={
                <Badge tone={draft.source === "demo" ? "orange" : "accent"}>
                  {draft.source === "demo"
                    ? "Demo"
                    : draft.source === "manual"
                      ? "Manual"
                      : `${Math.round(draft.overallConfidence * 100)}% confidence`}
                </Badge>
              }
            />
            <NutrientPanel totals={totals} />
          </Card>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <ItemsCard draft={draft} />
        {empty ? null : (
          <div className="space-y-3">
            <DefaultProfileNotice />
            <ScoreCard score={score} showGlycemic={glycemicRelevant} />
          </div>
        )}
      </div>

      <SaveBar draft={draft} onSaved={onReset} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Disclaimer className="flex-1" />
        <Button variant="secondary" onClick={onReset}>
          <RotateCcw className="size-4" aria-hidden="true" /> Analyze another
        </Button>
      </div>
    </div>
  );
}

function AnalyzeInner() {
  const status = useAnalysisStore((s) => s.status);
  const draft = useAnalysisStore((s) => s.draft);
  const error = useAnalysisStore((s) => s.error);
  const pendingImage = useAnalysisStore((s) => s.pendingImage);
  const burstKey = useAnalysisStore((s) => s.burstKey);
  const reset = useAnalysisStore((s) => s.reset);
  const startManual = useAnalysisStore((s) => s.startManual);
  const { analyzeFile, analyzeDemo, cancel } = useAnalyze();

  if (status === "analyzing") return <Analyzing image={pendingImage} onCancel={cancel} />;
  if (status === "ready" && draft)
    return <Result draft={draft} burstKey={burstKey} onReset={reset} />;

  return (
    <div className="space-y-6">
      {status === "error" && error ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-2xl border border-danger/40 bg-danger-soft p-4 text-sm"
        >
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={reset}>
            <Camera className="size-4" aria-hidden="true" /> Try again
          </Button>
        </div>
      ) : null}
      <CapturePanel onFile={analyzeFile} onSample={analyzeDemo} />
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-fg-muted">
        <span>No photo?</span>
        <Button variant="ghost" size="sm" onClick={() => startManual()}>
          <PencilLine className="size-4" aria-hidden="true" /> Log food by hand, search or barcode
        </Button>
      </div>
      <Disclaimer />
    </div>
  );
}

export function AnalyzeView() {
  return (
    <HydrationGate fallback={<Skeleton className="h-80" />}>
      <AnalyzeInner />
    </HydrationGate>
  );
}
