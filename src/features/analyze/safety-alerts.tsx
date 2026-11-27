import { OctagonAlert, ShieldAlert } from "lucide-react";
import { ALLERGEN_LABELS } from "@/lib/nutrition/labels";
import type { MealScore, Profile } from "@/lib/schemas";

/**
 * Allergen and pregnancy food-safety warnings, shown above the results and
 * never collapsed into the score list. Whenever the user has listed
 * allergies, a reminder stays visible even with no keyword match, because a
 * photo cannot reveal hidden ingredients.
 */
export function SafetyAlerts({
  score,
  profile,
}: {
  score: MealScore;
  profile: Pick<Profile, "allergies" | "conditions">;
}) {
  const allergyHits = score.reasons.filter((r) => r.source === "allergy");
  const pregnancyHits = score.reasons.filter(
    (r) => r.source === "pregnancy" && r.tone === "negative",
  );
  const hasAllergies = profile.allergies.length > 0;
  if (!hasAllergies && pregnancyHits.length === 0) return null;

  const urgent = allergyHits.length > 0 || pregnancyHits.length > 0;
  const Icon = urgent ? OctagonAlert : ShieldAlert;

  return (
    <section
      role={urgent ? "alert" : "note"}
      aria-label="Food safety warnings"
      className={
        urgent
          ? "flex gap-3 rounded-2xl border-2 border-danger bg-danger-soft p-4 text-sm text-fg"
          : "flex gap-3 rounded-2xl border border-warning/40 bg-warning-soft p-4 text-sm text-fg"
      }
    >
      <Icon
        className={
          urgent ? "mt-0.5 size-5 shrink-0 text-danger" : "mt-0.5 size-5 shrink-0 text-warning"
        }
        aria-hidden="true"
      />
      <div className="space-y-2">
        <p className="font-semibold">{urgent ? "Check before you eat" : "Allergen check"}</p>
        {[...allergyHits, ...pregnancyHits].length ? (
          <ul className="list-disc space-y-1 pl-5">
            {[...allergyHits, ...pregnancyHits].map((r, i) => (
              <li key={i}>{r.text}</li>
            ))}
          </ul>
        ) : null}
        {hasAllergies ? (
          <p>
            {allergyHits.length ? "" : "No listed allergen was recognized by name. "}A photo
            can&apos;t show hidden ingredients (sauces, oils, cross-contact). Always confirm
            ingredients for:{" "}
            <strong>{profile.allergies.map((a) => ALLERGEN_LABELS[a]).join(", ")}</strong>.
          </p>
        ) : null}
      </div>
    </section>
  );
}
