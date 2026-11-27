import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { MealScore } from "@/lib/schemas";
import { SafetyAlerts } from "./safety-alerts";

const baseScore: MealScore = { score: 70, grade: "good", reasons: [], swaps: [], glycemicLoad: 0 };

describe("SafetyAlerts", () => {
  it("shows allergen hits as an alert", () => {
    render(
      <SafetyAlerts
        score={{
          ...baseScore,
          reasons: [{ tone: "negative", source: "allergy", text: "Possible peanut allergen" }],
        }}
        profile={{ allergies: ["peanut"], conditions: [] }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Possible peanut allergen");
  });

  it("keeps an ingredient reminder visible for users with allergies even without a match", () => {
    render(<SafetyAlerts score={baseScore} profile={{ allergies: ["sesame"], conditions: [] }} />);
    expect(screen.getByRole("note")).toHaveTextContent(/can.t show hidden ingredients/);
  });

  it("renders nothing without allergies or pregnancy warnings", () => {
    const { container } = render(
      <SafetyAlerts score={baseScore} profile={{ allergies: [], conditions: [] }} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
