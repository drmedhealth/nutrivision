"use client";

import { HeartPulse, Save, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Chip, Segmented } from "@/components/ui/controls";
import { Disclaimer } from "@/components/ui/disclaimer";
import { Field, Input, Select } from "@/components/ui/field";
import {
  ACTIVITY_LABELS,
  ALLERGEN_LABELS,
  CONDITION_LABELS,
  DIET_LABELS,
  GOAL_LABELS,
} from "@/lib/nutrition/labels";
import { computeTargets } from "@/lib/nutrition/targets";
import {
  ACTIVITY_LEVELS,
  ALLERGENS,
  CONDITIONS,
  DIET_STYLES,
  GOALS,
  ProfileSchema,
  type ActivityLevel,
  type DietStyle,
  type Goal,
  type Profile,
  type Sex,
} from "@/lib/schemas";
import type { UnitSystem } from "@/lib/units";
import { useProfileStore } from "@/stores/profile-store";
import { useSettingsStore } from "@/stores/settings-store";
import { TargetsCard } from "./targets-card";
import { HeightInput, WeightInput } from "./unit-inputs";
import { WaterGoalField } from "./water-goal-field";

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

type Errors = Partial<Record<keyof Profile, string>>;

export function ProfileForm() {
  const saved = useProfileStore((s) => s.profile);
  const saveProfile = useProfileStore((s) => s.saveProfile);
  const [draft, setDraft] = useState<Profile>(saved);
  const [errors, setErrors] = useState<Errors>({});
  const units = useSettingsStore((s) => s.units);
  const setUnits = useSettingsStore((s) => s.setUnits);
  const [unitsKey, setUnitsKey] = useState(0);
  const preview = useMemo(() => {
    const parsed = ProfileSchema.safeParse(draft);
    return parsed.success ? computeTargets(parsed.data) : null;
  }, [draft]);

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const num = (v: string) => (v === "" ? Number.NaN : Number(v));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = ProfileSchema.safeParse(draft);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Profile | undefined;
        if (key && !next[key])
          next[key] = issue.code === "invalid_type" ? "Please enter a number." : issue.message;
      }
      setErrors(next);
      toast.error("Please fix the highlighted fields");
      return;
    }
    setErrors({});
    saveProfile(parsed.data);
    useProfileStore.getState().setOnboardingDone(true);
    toast.success("Profile saved. Targets updated.");
  };

  const pregnant = draft.conditions.includes("pregnancy");

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <form onSubmit={submit} noValidate className="space-y-6">
        <Card>
          <CardHeader
            icon={<UserRound className="size-5" aria-hidden="true" />}
            title="About you"
            description="Used for Mifflin-St Jeor energy targets."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name (optional)" className="sm:col-span-2">
              {(p) => (
                <Input
                  {...p}
                  value={draft.name}
                  maxLength={60}
                  autoComplete="given-name"
                  onChange={(e) => set("name", e.target.value)}
                />
              )}
            </Field>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-fg">Sex (for the BMR formula)</span>
              <Segmented<Sex>
                label="Sex"
                value={draft.sex}
                onChange={(v) => set("sex", v)}
                options={[
                  { value: "female", label: "Female" },
                  { value: "male", label: "Male" },
                  { value: "unspecified", label: "Prefer not to say" },
                ]}
              />
            </div>
            <Field label="Age" error={errors.age}>
              {(p) => (
                <Input
                  {...p}
                  type="number"
                  inputMode="numeric"
                  min={14}
                  max={110}
                  value={Number.isNaN(draft.age) ? "" : draft.age}
                  onChange={(e) => set("age", num(e.target.value))}
                />
              )}
            </Field>
            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-fg">Units</span>
              <Segmented<UnitSystem>
                label="Units"
                value={units}
                onChange={(u) => {
                  setUnits(u);
                  setUnitsKey((k) => k + 1);
                }}
                options={[
                  { value: "metric", label: "Metric (cm, kg, g)" },
                  { value: "imperial", label: "US (ft/in, lb, oz)" },
                ]}
              />
            </div>
            <div key={`h${unitsKey}`}>
              <HeightInput
                cm={draft.heightCm}
                units={units}
                error={errors.heightCm}
                onChange={(v) => set("heightCm", v)}
              />
            </div>
            <div key={`w${unitsKey}`}>
              <WeightInput
                kg={draft.weightKg}
                units={units}
                error={errors.weightKg}
                onChange={(v) => set("weightKg", v)}
              />
            </div>
            <Field label="Activity level">
              {(p) => (
                <Select
                  {...p}
                  value={draft.activity}
                  onChange={(e) => set("activity", e.target.value as ActivityLevel)}
                >
                  {ACTIVITY_LEVELS.map((a) => (
                    <option key={a} value={a}>
                      {ACTIVITY_LABELS[a]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={<HeartPulse className="size-5" aria-hidden="true" />}
            title="Goals & health"
            description="Meal scores and swaps adapt to these."
          />
          <div className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-fg">Goal</legend>
              <Segmented<Goal>
                label="Goal"
                className="flex w-full flex-wrap"
                value={draft.goal}
                onChange={(v) => set("goal", v)}
                options={GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g] }))}
              />
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-fg">Conditions</legend>
              <div className="flex flex-wrap gap-2">
                {CONDITIONS.map((c) => (
                  <Chip
                    key={c}
                    pressed={draft.conditions.includes(c)}
                    onToggle={() => set("conditions", toggle(draft.conditions, c))}
                  >
                    {CONDITION_LABELS[c]}
                  </Chip>
                ))}
              </div>
              <p className="mt-2 text-xs text-fg-subtle">Leave all unselected for none.</p>
            </fieldset>
            {pregnant ? (
              <Field label="Trimester">
                {(p) => (
                  <Select
                    {...p}
                    value={draft.pregnancyTrimester ?? 1}
                    onChange={(e) => set("pregnancyTrimester", Number(e.target.value) as 1 | 2 | 3)}
                  >
                    <option value={1}>First</option>
                    <option value={2}>Second</option>
                    <option value={3}>Third</option>
                  </Select>
                )}
              </Field>
            ) : null}
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-fg">Allergies</legend>
              <div className="flex flex-wrap gap-2">
                {ALLERGENS.map((a) => (
                  <Chip
                    key={a}
                    pressed={draft.allergies.includes(a)}
                    onToggle={() => set("allergies", toggle(draft.allergies, a))}
                  >
                    {ALLERGEN_LABELS[a]}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Diet style">
                {(p) => (
                  <Select
                    {...p}
                    value={draft.dietStyle}
                    onChange={(e) => set("dietStyle", e.target.value as DietStyle)}
                  >
                    {DIET_STYLES.map((d) => (
                      <option key={d} value={d}>
                        {DIET_LABELS[d]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Favorite cuisines" hint="Used by the meal planner.">
                {(p) => (
                  <Input
                    {...p}
                    value={draft.cuisines}
                    maxLength={200}
                    placeholder="e.g. Indian, Mediterranean"
                    onChange={(e) => set("cuisines", e.target.value)}
                  />
                )}
              </Field>
            </div>
          </div>
        </Card>

        <WaterGoalField profile={draft} />

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg">
            <Save className="size-4" aria-hidden="true" /> Save profile
          </Button>
          <p className="text-xs text-fg-subtle">Stored only in this browser.</p>
        </div>
      </form>

      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        {preview ? <TargetsCard targets={preview} /> : null}
        <Disclaimer />
      </div>
    </div>
  );
}
