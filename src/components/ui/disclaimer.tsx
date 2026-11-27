import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export const DISCLAIMER_TEXT =
  "NutriVision gives estimates only. It is not medical or dietetic advice. Consult a registered dietitian or your clinician, especially for CKD, pregnancy, diabetes medication or eating disorders.";

/** Contextual disclaimer. `compact` is used in the global footer strip. */
export function Disclaimer({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <p
        className={cn("flex items-start gap-1.5 text-xs leading-relaxed text-fg-subtle", className)}
      >
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-medium text-fg-muted">Estimates only. Not medical advice.</strong>{" "}
          Consult a registered dietitian, especially for CKD and pregnancy.
        </span>
      </p>
    );
  }
  return (
    <aside
      aria-label="Medical disclaimer"
      className={cn(
        "flex gap-3 rounded-2xl border border-warning/40 bg-warning-soft p-4 text-sm leading-relaxed text-fg",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
      <p>{DISCLAIMER_TEXT}</p>
    </aside>
  );
}
