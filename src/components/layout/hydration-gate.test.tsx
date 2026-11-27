import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useUIStore } from "@/stores/ui-store";
import { HydrationGate } from "./hydration-gate";

describe("HydrationGate", () => {
  it("hides mode-dependent UI until persisted settings have loaded", () => {
    useUIStore.setState({ hydrated: false });
    render(
      <HydrationGate>
        <p>Demo mode: pick a sample</p>
      </HydrationGate>,
    );
    expect(screen.queryByText(/Demo mode/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
    act(() => useUIStore.getState().setHydrated());
    expect(screen.getByText(/Demo mode/)).toBeInTheDocument();
  });
});
