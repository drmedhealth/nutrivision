"use client";

import {
  CalendarDays,
  ClipboardCopy,
  Eraser,
  Plus,
  Printer,
  Square,
  UtensilsCrossed,
  Wand2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { HydrationGate } from "@/components/layout/hydration-gate";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/controls";
import { Disclaimer } from "@/components/ui/disclaimer";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Markdown } from "@/components/ui/markdown";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { buildDemoPlan } from "@/features/demo/sample-meals";
import { fakeStream } from "@/features/demo/fake-stream";
import { useTargets } from "@/features/profile/use-targets";
import { getActiveProvider, useAIMode } from "@/features/settings/active-provider";
import { useTextStream } from "@/hooks/use-text-stream";
import { plannerSystemPrompt, plannerUserPrompt } from "@/lib/ai/prompts";
import { getSavedPlan, savePlan } from "@/lib/db/records";
import { DIET_LABELS, MEAL_TYPE_LABELS } from "@/lib/nutrition/labels";
import { emptyNutrients } from "@/lib/nutrition/totals";
import { PLAN_BUDGETS, type PlanBudget, type PlanRequest, type SavedPlan } from "@/lib/schemas";
import { createId } from "@/lib/utils/id";
import { useAnalysisStore } from "@/stores/analysis-store";
import { confirmAction } from "@/stores/confirm-store";
import { useProfileStore } from "@/stores/profile-store";
import { useUIStore } from "@/stores/ui-store";
import {
  parsePlanMeals,
  parseShoppingList,
  stripShoppingList,
  type PlannedMeal,
} from "./parse-plan";
import { ShoppingList } from "./shopping-list";

const DEFAULT_REQUEST: PlanRequest = {
  days: 3,
  mealsPerDay: 3,
  budget: "medium",
  cuisines: "",
  notes: "",
};

function PlannedMeals({ meals }: { meals: PlannedMeal[] }) {
  const startManual = useAnalysisStore((s) => s.startManual);
  const router = useRouter();

  const log = (m: PlannedMeal) => {
    const per100g = emptyNutrients();
    per100g.calories = m.kcal ?? 0;
    per100g.protein_g = m.protein ?? 0;
    startManual({
      name: m.title,
      mealType: m.mealType,
      notes:
        "From your meal plan. Only calories and protein were estimated; edit the item or add ingredients for a fuller picture.",
      items: [
        {
          id: createId(),
          name: m.title,
          portionG: 100,
          per100g,
          confidence: 1,
          glycemicIndex: null,
          foodGroup: "mixed",
        },
      ],
    });
    router.push("/analyze/");
  };

  return (
    <Card className="print:hidden">
      <CardHeader
        icon={<UtensilsCrossed className="size-5" aria-hidden="true" />}
        title="Log a planned meal"
        description="Opens it on the Analyze page to review, pick the date and save."
      />
      <ul className="grid gap-2 sm:grid-cols-2" aria-label="Planned meals">
        {meals.map((m, i) => (
          <li
            key={`${m.day}-${i}`}
            className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 p-2.5"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-fg">{m.title}</p>
              <p className="text-xs text-fg-muted">
                Day {m.day} · {MEAL_TYPE_LABELS[m.mealType]}
                {m.kcal ? ` · ~${m.kcal} kcal` : ""}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => log(m)}
              aria-label={`Log ${m.title}`}
            >
              <Plus className="size-4" aria-hidden="true" /> Log
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function PlannerInner() {
  const profile = useProfileStore((s) => s.profile);
  const targets = useTargets();
  const mode = useAIMode();
  const openSettings = useUIStore((s) => s.openSettings);
  const [req, setReq] = useState<PlanRequest>(DEFAULT_REQUEST);
  const [saved, setSaved] = useState<SavedPlan | null>(null);

  useEffect(() => {
    let alive = true;
    getSavedPlan()
      .then((p) => {
        if (alive && p) {
          setSaved(p);
          setReq(p.request);
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const onDone = useCallback(
    (text: string) => {
      const plan: SavedPlan = {
        text,
        request: req,
        createdAt: new Date().toISOString(),
        demo: mode === "demo",
      };
      setSaved(plan);
      void savePlan(plan).catch(() => toast.error("Couldn't save the plan on this device."));
    },
    [req, mode],
  );
  const { text: streamText, status, error, start, stop, reset } = useTextStream(onDone);
  const streaming = status === "streaming";
  const text = streaming || status === "error" ? streamText : (saved?.text ?? streamText);
  const complete = !streaming && Boolean(text);

  const shopping = useMemo(() => (complete ? parseShoppingList(text) : []), [text, complete]);
  const planBody = useMemo(
    () => (complete && shopping.length ? stripShoppingList(text) : text),
    [text, complete, shopping.length],
  );
  const plannedMeals = useMemo(() => (complete ? parsePlanMeals(text) : []), [text, complete]);

  const generate = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "none") {
      openSettings();
      return;
    }
    const request = { ...req, cuisines: req.cuisines || profile.cuisines };
    void start(async function* (signal) {
      if (mode === "demo") {
        yield* fakeStream(buildDemoPlan(request.days), signal);
        return;
      }
      const provider = await getActiveProvider();
      yield* provider.streamText([{ role: "user", content: plannerUserPrompt(request) }], {
        system: plannerSystemPrompt(profile, targets),
        signal,
        maxTokens: 32000,
      });
    });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Plan copied as Markdown");
    } catch {
      toast.error("Clipboard access was blocked");
    }
  };

  const clear = async () => {
    const ok = await confirmAction({
      title: "Clear this meal plan?",
      description: "The saved plan will be removed from this device.",
      confirmLabel: "Clear plan",
    });
    if (!ok) return;
    const previous = saved;
    reset();
    setSaved(null);
    await savePlan(null).catch(() => undefined);
    if (previous)
      toast("Plan cleared", {
        action: {
          label: "Undo",
          onClick: () => {
            setSaved(previous);
            void savePlan(previous);
          },
        },
      });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <form
        onSubmit={generate}
        className="space-y-6 lg:sticky lg:top-24 lg:self-start print:hidden"
      >
        <Card>
          <CardHeader
            icon={<CalendarDays className="size-5" aria-hidden="true" />}
            title="Plan settings"
            description={`Targets: ${targets.calories} kcal · ${targets.protein_g} g protein`}
          />
          <div className="space-y-4">
            <Field label={`Days: ${req.days}`}>
              {(p) => (
                <input
                  {...p}
                  type="range"
                  min={1}
                  max={7}
                  value={req.days}
                  onChange={(e) => setReq({ ...req, days: Number(e.target.value) })}
                  className="w-full accent-[var(--accent)]"
                />
              )}
            </Field>
            <Field label="Meals per day">
              {(p) => (
                <Select
                  {...p}
                  value={req.mealsPerDay}
                  onChange={(e) => setReq({ ...req, mealsPerDay: Number(e.target.value) })}
                >
                  {[2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                      {n > 3 ? " (incl. snacks)" : ""}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="space-y-1.5">
              <span className="text-sm font-medium text-fg">Budget</span>
              <Segmented<PlanBudget>
                label="Budget"
                className="w-full"
                value={req.budget}
                onChange={(budget) => setReq({ ...req, budget })}
                options={PLAN_BUDGETS.map((b) => ({
                  value: b,
                  label: b[0]?.toUpperCase() + b.slice(1),
                }))}
              />
            </div>
            <Field
              label="Cuisines"
              hint={profile.cuisines ? `Defaults to your profile: ${profile.cuisines}` : undefined}
            >
              {(p) => (
                <Input
                  {...p}
                  value={req.cuisines}
                  maxLength={200}
                  placeholder="e.g. Mediterranean, South Indian"
                  onChange={(e) => setReq({ ...req, cuisines: e.target.value })}
                />
              )}
            </Field>
            <Field label="Anything else?">
              {(p) => (
                <Textarea
                  {...p}
                  value={req.notes}
                  maxLength={400}
                  placeholder="e.g. 15-minute breakfasts, no mushrooms"
                  onChange={(e) => setReq({ ...req, notes: e.target.value })}
                />
              )}
            </Field>
            {streaming ? (
              <Button type="button" variant="outline" className="w-full" onClick={stop}>
                <Square className="size-4" aria-hidden="true" /> Stop
              </Button>
            ) : (
              <Button type="submit" size="lg" className="w-full">
                <Wand2 className="size-5" aria-hidden="true" />{" "}
                {mode === "none"
                  ? "Add a key to generate"
                  : text
                    ? "Generate a new plan"
                    : "Generate plan"}
              </Button>
            )}
            {mode === "demo" ? (
              <p className="text-xs text-fg-subtle">
                Demo mode: a sample plan trimmed to {req.days} day{req.days === 1 ? "" : "s"}.
              </p>
            ) : null}
          </div>
        </Card>
        <Disclaimer />
      </form>

      <div className="space-y-6">
        <Card aria-live="polite" aria-busy={streaming}>
          {!text && !streaming && !error ? (
            <EmptyState
              icon={<Wand2 className="size-6" aria-hidden="true" />}
              title="Your plan will stream here"
              description={`Plans respect your diet (${DIET_LABELS[profile.dietStyle]}), allergies and conditions, and come with a shopping list.`}
            />
          ) : (
            <>
              {complete ? (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 print:hidden">
                  <p className="text-xs text-fg-subtle">
                    {saved
                      ? `Saved on this device · ${new Date(saved.createdAt).toLocaleString()}${saved.demo ? " · demo" : ""}`
                      : "Plan"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="ghost" size="sm" onClick={copy}>
                      <ClipboardCopy className="size-4" aria-hidden="true" /> Copy
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => window.print()}>
                      <Printer className="size-4" aria-hidden="true" /> Print
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => void clear()}>
                      <Eraser className="size-4" aria-hidden="true" /> Clear
                    </Button>
                  </div>
                </div>
              ) : null}
              {error ? (
                <p role="alert" className="mb-4 rounded-xl bg-danger-soft p-3 text-sm">
                  {error}
                </p>
              ) : null}
              {text ? (
                <Markdown text={planBody} className="text-sm leading-relaxed text-fg-muted" />
              ) : null}
              {streaming && !text ? (
                <div className="space-y-3" aria-label="Generating">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : null}
              {streaming && text ? (
                <span
                  className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-accent align-middle"
                  aria-hidden="true"
                />
              ) : null}
            </>
          )}
        </Card>
        {shopping.length ? <ShoppingList key={text.length} items={shopping} /> : null}
        {plannedMeals.length ? <PlannedMeals meals={plannedMeals} /> : null}
      </div>
    </div>
  );
}

export function PlannerView() {
  return (
    <HydrationGate fallback={<Skeleton className="h-96" />}>
      <PlannerInner />
    </HydrationGate>
  );
}
