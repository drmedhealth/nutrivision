import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PROFILE } from "@/lib/schemas";
import { useProfileStore } from "@/stores/profile-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { OnboardingDialog } from "./onboarding-dialog";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

describe("OnboardingDialog", () => {
  beforeEach(() => {
    useUIStore.setState({ hydrated: true });
    useSettingsStore.setState({ units: "metric", demoMode: true });
    useProfileStore.setState({ profile: DEFAULT_PROFILE, completed: false, onboardingDone: false });
  });

  it("walks through welcome → profile → demo and marks the profile complete", async () => {
    render(<OnboardingDialog />);
    await userEvent.click(screen.getByRole("button", { name: /Get started/ }));
    const age = screen.getByLabelText("Age");
    await userEvent.clear(age);
    await userEvent.type(age, "45");
    await userEvent.click(screen.getByRole("button", { name: "Type 2 diabetes" }));
    await userEvent.click(screen.getByRole("button", { name: /Save and continue/ }));
    expect(useProfileStore.getState().completed).toBe(true);
    expect(useProfileStore.getState().profile.age).toBe(45);
    expect(useProfileStore.getState().profile.conditions).toEqual(["type2_diabetes"]);
    await userEvent.click(screen.getByRole("button", { name: /Use the demo/ }));
    expect(useProfileStore.getState().onboardingDone).toBe(true);
    expect(useSettingsStore.getState().demoMode).toBe(true);
  });

  it("can be skipped, leaving the default profile in use", async () => {
    render(<OnboardingDialog />);
    await userEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(useProfileStore.getState().onboardingDone).toBe(true);
    expect(useProfileStore.getState().completed).toBe(false);
  });

  it("is not shown once onboarding is done", () => {
    act(() => useProfileStore.setState({ onboardingDone: true }));
    render(<OnboardingDialog />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
