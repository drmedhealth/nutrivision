"use client";

import { ArrowRight, KeyRound, Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip, Segmented } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { HeightInput, WeightInput } from "@/features/profile/unit-inputs";
import { ALLERGEN_LABELS, CONDITION_LABELS, GOAL_LABELS } from "@/lib/nutrition/labels";
import {
  ALLERGENS,
  CONDITIONS,
  GOALS,
  ProfileSchema,
  type Goal,
  type Profile,
  type Sex,
} from "@/lib/schemas";
import type { UnitSystem } from "@/lib/units";
import { useProfileStore } from "@/stores/profile-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";

type Step = "welcome" | "profile" | "ai";

const toggle = <T,>(list: readonly T[], item: T): T[] =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

/** Pages where a first-run modal would get in the way of reading. */
const QUIET_PATHS = ["/privacy", "/terms", "/support"];

/** First-run flow: welcome → quick profile → add a key or use the demo. */
export function OnboardingDialog() {
  const hydrated = useUIStore((s) => s.hydrated);
  const done = useProfileStore((s) => s.onboardingDone);
  const pathname = usePathname();
  if (!hydrated || done || QUIET_PATHS.some((p) => pathname.startsWith(p))) return null;
  return <Onboarding />;
}

function Onboarding() {
  const saved = useProfileStore((s) => s.profile);
  const saveProfile = useProfileStore((s) => s.saveProfile);
  const setDone = useProfileStore((s) => s.setOnboardingDone);
  const units = useSettingsStore((s) => s.units);
  const setUnits = useSettingsStore((s) => s.setUnits);
  const setDemoMode = useSettingsStore((s) => s.setDemoMode);
  const openSettings = useUIStore((s) => s.openSettings);
  const [step, setStep] = useState<Step>("welcome");
  const [draft, setDraft] = useState<Profile>(saved);
  const [error, setError] = useState<string | null>(null);
  const [unitsKey, setUnitsKey] = useState(0);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const skip = () => {
    setDone(true);
    toast("Using a default profile. You can set yours any time under Profile.");
  };

  const saveAndContinue = () => {
    const parsed = ProfileSchema.safeParse(draft);
    if (!parsed.success) {
      const field = String(parsed.error.issues[0]?.path[0] ?? "");
      setError(
        field === "age"
          ? "Enter an age between 14 and 110."
          : field === "heightCm"
            ? "Enter a height between 120 and 230 cm (3 ft 11 in – 7 ft 6 in)."
            : field === "weightKg"
              ? "Enter a weight between 30 and 300 kg (66–661 lb)."
              : "Please check the highlighted values.",
      );
      return;
    }
    setError(null);
    saveProfile(parsed.data);
    setStep("ai");
  };

  const title =
    step === "welcome"
      ? "Welcome to NutriVision"
      : step === "profile"
        ? "A quick profile"
        : "Connect AI or try the demo";

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) skip();
      }}
      title={title}
      description={
        step === "welcome"
          ? "Snap a meal and get nutrition estimates and a score that fits your health profile."
          : step === "profile"
            ? "Used for your daily targets and meal scores. Stored only in this browser."
            : "NutriVision uses your own AI key. It stays encrypted on this device."
      }
      className="w-[min(96vw,36rem)]"
      footer={
        step === "welcome" ? (
          <>
            <Button variant="ghost" onClick={skip}>
              Skip for now
            </Button>
            <Button onClick={() => setStep("profile")}>
              Get started <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </>
        ) : step === "profile" ? (
          <>
            <Button variant="ghost" onClick={() => setStep("ai")}>
              Use a default profile
            </Button>
            <Button onClick={saveAndContinue}>
              Save and continue <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </>
        ) : null
      }
    >
      {step === "welcome" ? (
        <ul className="space-y-2 text-sm text-fg-muted">
          <li>• No account, no tracking: your log stays in this browser.</li>
          <li>• Bring your own AI key (Anthropic, OpenAI, Gemini, OpenRouter or local Ollama).</li>
          <li>• Or explore everything with sample data in demo mode.</li>
          <li className="pt-2 text-xs text-fg-subtle">Estimates only. Not medical advice.</li>
        </ul>
      ) : step === "profile" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-fg">Units</span>
            <Segmented<UnitSystem>
              label="Units"
              size="sm"
              value={units}
              onChange={(u) => {
                setUnits(u);
                setUnitsKey((k) => k + 1);
              }}
              options={[
                { value: "metric", label: "Metric" },
                { value: "imperial", label: "US / imperial" },
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-fg">Sex (for the energy formula)</span>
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
          <div className="grid gap-3 sm:grid-cols-3" key={unitsKey}>
            <Field label="Age">
              {(p) => (
                <Input
                  {...p}
                  type="number"
                  inputMode="numeric"
                  min={14}
                  max={110}
                  value={Number.isNaN(draft.age) ? "" : draft.age}
                  onChange={(e) =>
                    set("age", e.target.value === "" ? Number.NaN : Number(e.target.value))
                  }
                />
              )}
            </Field>
            <HeightInput cm={draft.heightCm} units={units} onChange={(v) => set("heightCm", v)} />
            <WeightInput kg={draft.weightKg} units={units} onChange={(v) => set("weightKg", v)} />
          </div>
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
            <legend className="mb-2 text-sm font-medium text-fg">Conditions (optional)</legend>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((c) => (
                <Chip
                  key={c}
                  pressed={draft.conditions.includes(c)}
                  onToggle={() => {
                    const conditions = toggle(draft.conditions, c);
                    setDraft((d) => ({
                      ...d,
                      conditions,
                      pregnancyTrimester: conditions.includes("pregnancy")
                        ? (d.pregnancyTrimester ?? 1)
                        : null,
                    }));
                  }}
                >
                  {CONDITION_LABELS[c]}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-fg">Allergies (optional)</legend>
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
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setDemoMode(false);
              setDone(true);
              openSettings();
            }}
            className="flex flex-col items-start gap-2 rounded-2xl border border-border-strong p-4 text-left hover:border-accent"
          >
            <KeyRound className="size-6 text-accent" aria-hidden="true" />
            <span className="font-semibold text-fg">Add my API key</span>
            <span className="text-sm text-fg-muted">
              Analyze your own photos. Requests go straight from your browser to the provider.
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDemoMode(true);
              setDone(true);
              toast.success("Demo mode on. Try a sample meal on the Analyze page.");
            }}
            className="flex flex-col items-start gap-2 rounded-2xl border border-border-strong p-4 text-left hover:border-accent"
          >
            <Sparkles className="size-6 text-accent-2" aria-hidden="true" />
            <span className="font-semibold text-fg">Use the demo</span>
            <span className="text-sm text-fg-muted">
              Sample meals, a sample plan and canned chat. No key needed.
            </span>
          </button>
        </div>
      )}
    </Dialog>
  );
}
