"use client";

import { CalendarDays, Square, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/controls";
import { Disclaimer } from "@/components/ui/disclaimer";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Markdown } from "@/components/ui/markdown";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { DEMO_PLAN } from "@/features/demo/sample-meals";
import { fakeStream } from "@/features/demo/fake-stream";
import { useTargets } from "@/features/profile/use-targets";
import { getActiveProvider, useAIMode } from "@/features/settings/active-provider";
import { useTextStream } from "@/hooks/use-text-stream";
import { plannerSystemPrompt, plannerUserPrompt } from "@/lib/ai/prompts";
import { PLAN_BUDGETS, type PlanBudget, type PlanRequest } from "@/lib/schemas";
import { useProfileStore } from "@/stores/profile-store";
import { useUIStore } from "@/stores/ui-store";
import { parseShoppingList, stripShoppingList } from "./parse-plan";
import { ShoppingList } from "./shopping-list";

export function PlannerView() {
  const profile = useProfileStore((s) => s.profile);
  const targets = useTargets();
  const mode = useAIMode();
  const openSettings = useUIStore((s) => s.openSettings);
  const { text, status, error, start, stop } = useTextStream();
  const [req, setReq] = useState<PlanRequest>({
    days: 3,
    mealsPerDay: 3,
    budget: "medium",
    cuisines: "",
    notes: "",
  });

  const shopping = useMemo(
    () => (status === "done" ? parseShoppingList(text) : []),
    [text, status],
  );
  const planBody = useMemo(
    () => (status === "done" && shopping.length ? stripShoppingList(text) : text),
    [text, status, shopping.length],
  );

  const generate = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "none") {
      openSettings();
      return;
    }
    const request = { ...req, cuisines: req.cuisines || profile.cuisines };
    void start(async function* (signal) {
      if (mode === "demo") {
        yield* fakeStream(DEMO_PLAN, signal);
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

  const streaming = status === "streaming";

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <form onSubmit={generate} className="space-y-6 lg:sticky lg:top-24 lg:self-start">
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
                {mode === "none" ? "Add a key to generate" : "Generate plan"}
              </Button>
            )}
          </div>
        </Card>
        <Disclaimer />
      </form>

      <div className="space-y-6">
        <Card aria-live="polite" aria-busy={streaming}>
          {status === "idle" ? (
            <EmptyState
              icon={<Wand2 className="size-6" aria-hidden="true" />}
              title="Your plan will stream here"
              description={`Plans respect your diet (${profile.dietStyle}), allergies and conditions, and come with a shopping list.`}
            />
          ) : (
            <>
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
      </div>
    </div>
  );
}
