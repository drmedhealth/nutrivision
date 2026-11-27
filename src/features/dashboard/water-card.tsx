"use client";

import { Droplets, Minus, Plus } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { waterGoal } from "@/lib/nutrition/water";
import { flOzToMl, formatVolume } from "@/lib/units";
import { useBodyStore } from "@/stores/body-store";
import { useProfileStore } from "@/stores/profile-store";
import { useSettingsStore } from "@/stores/settings-store";

/** Daily water ring with quick-add buttons. */
export function WaterCard({ day }: { day: string }) {
  const ml = useBodyStore((s) => s.water[day] ?? 0);
  const loadWater = useBodyStore((s) => s.loadWater);
  const addWater = useBodyStore((s) => s.addWater);
  const profile = useProfileStore((s) => s.profile);
  const override = useProfileStore((s) => s.waterGoalMl);
  const units = useSettingsStore((s) => s.units);
  const goal = waterGoal(profile, override);
  const steps = units === "imperial" ? [flOzToMl(8), flOzToMl(16)] : [250, 500];

  useEffect(() => {
    void loadWater(day);
  }, [day, loadWater]);

  return (
    <Card>
      <CardHeader
        icon={<Droplets className="size-5" aria-hidden="true" />}
        title="Water"
        description={`Goal ${formatVolume(goal, units)}${override ? " (your own)" : ""}`}
      />
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <ProgressRing
          label="Water"
          value={ml}
          max={goal}
          size={112}
          color="var(--fiber)"
          valueLabel={formatVolume(ml, units)}
          sublabel={`of ${formatVolume(goal, units)}`}
        />
        <div className="flex flex-1 flex-wrap justify-center gap-2 sm:justify-start">
          {steps.map((s) => (
            <Button key={s} variant="secondary" size="sm" onClick={() => void addWater(day, s)}>
              <Plus className="size-4" aria-hidden="true" /> {formatVolume(s, units)}
            </Button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            disabled={ml <= 0}
            onClick={() => void addWater(day, -(steps[0] ?? 250))}
            aria-label={`Remove ${formatVolume(steps[0] ?? 250, units)}`}
          >
            <Minus className="size-4" aria-hidden="true" /> {formatVolume(steps[0] ?? 250, units)}
          </Button>
        </div>
      </div>
    </Card>
  );
}
