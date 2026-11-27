"use client";

import { Camera, CircleGauge, Sparkles, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Disclaimer } from "@/components/ui/disclaimer";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { SAMPLE_MEALS } from "@/features/demo/sample-meals";
import { useTargets } from "@/features/profile/use-targets";
import { toFoodItems } from "@/lib/nutrition/totals";
import type { Meal, MealType } from "@/lib/schemas";
import { toDayKey } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { useLogStore } from "@/stores/log-store";
import { useProfileStore } from "@/stores/profile-store";
import { useSettingsStore } from "@/stores/settings-store";
import { BudgetCard } from "./budget-card";
import { MacroRings } from "./macro-rings";
import { MealList } from "./meal-list";
import { TrendChart } from "./trend-chart";
import { useLog } from "./use-log";

const SAMPLE_DAY: { sample: number; type: MealType; hour: number }[] = [
  { sample: 2, type: "breakfast", hour: 8 },
  { sample: 0, type: "lunch", hour: 13 },
];

function buildSampleDay(): Meal[] {
  return SAMPLE_DAY.flatMap(({ sample, type, hour }) => {
    const s = SAMPLE_MEALS[sample];
    if (!s) return [];
    const at = new Date();
    at.setHours(hour, 0, 0, 0);
    return [
      {
        id: createId(),
        createdAt: at.toISOString(),
        day: toDayKey(at),
        mealType: type,
        name: s.analysis.meal_name,
        items: toFoodItems(s.analysis, createId),
        overallConfidence: s.analysis.overall_confidence,
        aiSwaps: [],
        notes: s.analysis.notes,
        thumbnail: s.image,
        source: "demo" as const,
      },
    ];
  });
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading your log">
      <Skeleton className="h-56" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

export function DashboardView() {
  const { status, error, reload, week, today } = useLog();
  const targets = useTargets();
  const profile = useProfileStore((s) => s.profile);
  const demoMode = useSettingsStore((s) => s.demoMode);
  const saveMeal = useLogStore((s) => s.saveMeal);
  const [seeding, setSeeding] = useState(false);

  const seed = async () => {
    setSeeding(true);
    try {
      for (const meal of buildSampleDay()) await saveMeal(meal);
      toast.success("Sample meals added to today");
    } finally {
      setSeeding(false);
    }
  };

  if (status === "idle" || status === "loading") return <DashboardSkeleton />;
  if (status === "error") {
    return (
      <Card>
        <EmptyState
          icon={<CircleGauge className="size-6" aria-hidden="true" />}
          title="Couldn't open your local log"
          description={
            error ?? "IndexedDB may be disabled (for example in some private browsing modes)."
          }
          action={<Button onClick={() => void reload()}>Retry</Button>}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          icon={<CircleGauge className="size-5" aria-hidden="true" />}
          title="Today"
          description={`${today.meals.length} meal${today.meals.length === 1 ? "" : "s"} logged`}
          action={
            <Link
              href="/analyze/"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-medium text-accent-fg"
            >
              <Camera className="size-4" aria-hidden="true" /> Add meal
            </Link>
          }
        />
        <MacroRings totals={today.totals} targets={targets} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader
            icon={<UtensilsCrossed className="size-5" aria-hidden="true" />}
            title="Meals today"
          />
          {today.meals.length ? (
            <MealList meals={today.meals} profile={profile} targets={targets} />
          ) : (
            <EmptyState
              icon={<Camera className="size-6" aria-hidden="true" />}
              title="Nothing logged yet"
              description="Snap your first meal to start tracking."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link
                    href="/analyze/"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-medium text-accent-fg"
                  >
                    Analyze a meal
                  </Link>
                  {demoMode ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-10"
                      onClick={seed}
                      loading={seeding}
                    >
                      <Sparkles className="size-4" aria-hidden="true" /> Load sample day
                    </Button>
                  ) : null}
                </div>
              }
            />
          )}
        </Card>
        <BudgetCard totals={today.totals} targets={targets} />
      </div>

      <TrendChart week={week} target={targets.calories} />
      <Disclaimer />
    </div>
  );
}
