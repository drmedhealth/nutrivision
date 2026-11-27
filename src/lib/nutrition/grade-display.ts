import type { MealScore } from "@/lib/schemas";

type Grade = MealScore["grade"];

export const GRADE_TONE: Record<Grade, "success" | "accent" | "warning" | "danger" | "neutral"> = {
  excellent: "success",
  good: "accent",
  fair: "warning",
  poor: "danger",
  na: "neutral",
};

export const GRADE_COLOR: Record<Grade, string> = {
  excellent: "var(--success)",
  good: "var(--accent)",
  fair: "var(--warning)",
  poor: "var(--danger)",
  na: "var(--fg-subtle)",
};

export const gradeLabel = (g: Grade) => (g === "na" ? "n/a" : g);

/** Score text for badges: a number, or "n/a" when the meal can't be scored. */
export const scoreText = (s: Pick<MealScore, "grade" | "score">) =>
  s.grade === "na" ? "n/a" : String(s.score);
