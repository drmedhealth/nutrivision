"use client";

import { Droplets } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { computeWaterGoal } from "@/lib/nutrition/water";
import type { Profile } from "@/lib/schemas";
import { flOzToMl, formatVolume, mlToFlOz } from "@/lib/units";
import { useProfileStore } from "@/stores/profile-store";
import { useSettingsStore } from "@/stores/settings-store";

/** Daily water goal: computed from the profile unless the user sets their own. */
export function WaterGoalField({ profile }: { profile: Profile }) {
  const override = useProfileStore((s) => s.waterGoalMl);
  const setWaterGoal = useProfileStore((s) => s.setWaterGoal);
  const units = useSettingsStore((s) => s.units);
  const imperial = units === "imperial";
  const computed = Number.isFinite(profile.weightKg) ? computeWaterGoal(profile) : null;
  const [text, setText] = useState(() =>
    override === null ? "" : String(imperial ? mlToFlOz(override) : override),
  );

  return (
    <Card>
      <CardHeader
        icon={<Droplets className="size-5" aria-hidden="true" />}
        title="Water goal"
        description={
          computed
            ? `Suggested ${formatVolume(computed, units)} a day from your weight and activity. If you have kidney, heart or liver disease, follow your clinician's fluid advice.`
            : "Enter your weight to get a suggestion."
        }
      />
      <div className="flex flex-wrap items-end gap-2">
        <Field label={`Your own goal (${imperial ? "fl oz" : "ml"}, optional)`} className="flex-1">
          {(p) => (
            <Input
              {...p}
              type="number"
              inputMode="numeric"
              min={0}
              value={text}
              placeholder={computed ? String(imperial ? mlToFlOz(computed) : computed) : ""}
              onChange={(e) => {
                setText(e.target.value);
                const n = Number(e.target.value);
                if (e.target.value === "" || !Number.isFinite(n) || n <= 0) setWaterGoal(null);
                else setWaterGoal(imperial ? flOzToMl(n) : n);
              }}
            />
          )}
        </Field>
        {override !== null ? (
          <Button
            variant="ghost"
            className="h-11"
            onClick={() => {
              setText("");
              setWaterGoal(null);
            }}
          >
            Use suggested
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
