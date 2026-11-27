"use client";

import { ArrowRight, CircleAlert, CircleCheck, Info, Repeat2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/misc";
import { ProgressRing } from "@/components/ui/progress-ring";
import type { MealScore, ReasonTone } from "@/lib/schemas";

const TONE_ICON: Record<ReasonTone, React.ReactNode> = {
  positive: <CircleCheck className="size-4 text-success" aria-hidden="true" />,
  negative: <CircleAlert className="size-4 text-danger" aria-hidden="true" />,
  info: <Info className="size-4 text-fg-subtle" aria-hidden="true" />,
};

const GRADE_TONE = {
  excellent: "success",
  good: "accent",
  fair: "warning",
  poor: "danger",
} as const;
const SCORE_COLOR = {
  excellent: "var(--success)",
  good: "var(--accent)",
  fair: "var(--warning)",
  poor: "var(--danger)",
} as const;

export function ScoreCard({ score, showGlycemic }: { score: MealScore; showGlycemic: boolean }) {
  return (
    <Card>
      <CardHeader
        title="Meal score for your profile"
        description="Rule-based and explainable. Each reason shows where points came from."
        action={<Badge tone={GRADE_TONE[score.grade]}>{score.grade}</Badge>}
      />
      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="flex shrink-0 flex-col items-center gap-2">
          <ProgressRing
            value={score.score}
            max={100}
            size={120}
            stroke={12}
            color={SCORE_COLOR[score.grade]}
            label="Score"
            valueLabel={`${score.score}`}
            sublabel="/ 100"
          />
          {showGlycemic ? (
            <p className="text-xs text-fg-muted">
              Glycaemic load{" "}
              <span className="font-semibold text-fg tabular-nums">{score.glycemicLoad}</span>
            </p>
          ) : null}
        </div>
        <ul className="flex-1 space-y-2" aria-label="Score reasons">
          {score.reasons.map((r, i) => (
            <li key={i} className="flex gap-2 text-sm leading-snug">
              <span className="mt-0.5 shrink-0">{TONE_ICON[r.tone]}</span>
              <span className="text-fg">{r.text}</span>
            </li>
          ))}
        </ul>
      </div>
      {score.swaps.length ? (
        <div className="mt-6 border-t border-border pt-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-fg">
            <Repeat2 className="size-4 text-accent-2" aria-hidden="true" /> Smart swaps
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {score.swaps.map((s) => (
              <li key={`${s.from}-${s.to}`} className="rounded-xl bg-surface-2 p-3 text-sm">
                <p className="flex flex-wrap items-center gap-1.5 font-medium text-fg">
                  <span>{s.from}</span>
                  <ArrowRight className="size-3.5 text-fg-subtle" aria-label="swap for" />
                  <span className="text-accent">{s.to}</span>
                </p>
                <p className="mt-1 text-xs text-fg-muted">{s.why}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
