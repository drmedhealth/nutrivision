import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { makeItem } from "@/lib/nutrition/test-fixtures";
import { sumItems } from "@/lib/nutrition/totals";
import { useAnalysisStore } from "@/stores/analysis-store";
import { useSettingsStore } from "@/stores/settings-store";
import { ItemsEditor } from "./items-editor";
import { NutrientPanel } from "./nutrient-panel";

function Harness() {
  const items = useAnalysisStore((s) => s.draft?.items ?? []);
  const updateItem = useAnalysisStore((s) => s.updateItem);
  const removeItem = useAnalysisStore((s) => s.removeItem);
  return (
    <>
      <ItemsEditor items={items} onUpdate={updateItem} onRemove={removeItem} />
      <NutrientPanel totals={sumItems(items)} />
    </>
  );
}

describe("ItemsEditor + NutrientPanel", () => {
  beforeEach(() => {
    useSettingsStore.setState({ units: "metric" });
    act(() =>
      useAnalysisStore.getState().succeed({
        name: "Test",
        mealType: "lunch",
        items: [
          makeItem("Rice", 100, { calories: 130, carbs_g: 28 }),
          makeItem("Chicken", 100, { calories: 165, protein_g: 31 }),
        ],
        overallConfidence: 0.9,
        aiSwaps: [],
        notes: "",
        imageDataUrl: null,
        thumbnail: null,
        source: "demo",
      }),
    );
  });

  it("recalculates totals when a portion is increased", async () => {
    render(<Harness />);
    expect(screen.getByText("295")).toBeInTheDocument();
    await userEvent.click(
      screen.getAllByRole("button", { name: /increase portion/i })[0] as HTMLElement,
    );
    // Rice 110 g → 143 kcal; total 308
    expect(screen.getByText("308")).toBeInTheDocument();
  });

  it("removes an item and updates totals", async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Chicken" }));
    expect(await screen.findByText("130")).toBeInTheDocument();
  });

  it("marks a 0 g item as not counted", async () => {
    render(<Harness />);
    const input = screen.getAllByLabelText(/Portion in grams/)[0] as HTMLInputElement;
    await userEvent.clear(input);
    expect(screen.getByText("Not counted at 0 g")).toBeInTheDocument();
  });

  it("shows portions in ounces when imperial units are selected", () => {
    useSettingsStore.setState({ units: "imperial" });
    render(<Harness />);
    expect(screen.getAllByLabelText(/Portion in ounces/)[0]).toHaveValue(3.5);
  });
});
