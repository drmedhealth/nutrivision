import { act, render, screen, within } from "@testing-library/react";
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

  it("takes height in ft + in and weight in lb when Imperial is chosen", async () => {
    const user = userEvent.setup();
    render(<OnboardingDialog />);
    await user.click(screen.getByRole("button", { name: /Get started/ }));
    const group = screen.getByRole("radiogroup", { name: "Units" });
    expect(within(group).getByRole("radio", { name: /Metric/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    // Keyboard: the active radio is focusable and arrows switch the unit.
    within(group)
      .getByRole("radio", { name: /Metric/ })
      .focus();
    await user.keyboard("{ArrowLeft}");
    expect(useSettingsStore.getState().units).toBe("imperial");
    expect(within(group).getByRole("radio", { name: /Imperial/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    const feet = screen.getByLabelText("Height, feet");
    const inches = screen.getByLabelText("Height, inches");
    const weight = screen.getByLabelText("Weight (lb)");
    await user.clear(feet);
    await user.type(feet, "5");
    await user.clear(inches);
    await user.type(inches, "10");
    await user.clear(weight);
    await user.type(weight, "180");
    await user.click(screen.getByRole("button", { name: /Save and continue/ }));

    const { profile } = useProfileStore.getState();
    expect(profile.heightCm).toBe(177.8);
    expect(profile.weightKg).toBe(81.65);
    expect(useSettingsStore.getState().units).toBe("imperial");
  });

  it("converts what was typed when the unit changes mid-entry", async () => {
    const user = userEvent.setup();
    render(<OnboardingDialog />);
    await user.click(screen.getByRole("button", { name: /Get started/ }));
    await user.click(screen.getByRole("radio", { name: /Imperial/ }));
    await user.clear(screen.getByLabelText("Height, feet"));
    await user.type(screen.getByLabelText("Height, feet"), "6");
    await user.clear(screen.getByLabelText("Height, inches"));
    await user.type(screen.getByLabelText("Height, inches"), "1");
    await user.clear(screen.getByLabelText("Weight (lb)"));
    await user.type(screen.getByLabelText("Weight (lb)"), "200");

    await user.click(screen.getByRole("radio", { name: /Metric/ }));
    expect(screen.getByLabelText("Height (cm)")).toHaveValue(185.4);
    expect(screen.getByLabelText("Weight (kg)")).toHaveValue(90.7);

    await user.click(screen.getByRole("radio", { name: /Imperial/ }));
    expect(screen.getByLabelText("Height, feet")).toHaveValue(6);
    expect(screen.getByLabelText("Height, inches")).toHaveValue(1);
    expect(screen.getByLabelText("Weight (lb)")).toHaveValue(200);
  });

  it("shows validation messages in the active unit", async () => {
    const user = userEvent.setup();
    render(<OnboardingDialog />);
    await user.click(screen.getByRole("button", { name: /Get started/ }));
    await user.click(screen.getByRole("radio", { name: /Imperial/ }));
    await user.clear(screen.getByLabelText("Weight (lb)"));
    await user.type(screen.getByLabelText("Weight (lb)"), "40");
    await user.click(screen.getByRole("button", { name: /Save and continue/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("between 66.2 and 661.3 lb");
    expect(screen.getByLabelText("Weight (lb)")).toHaveAttribute("aria-invalid", "true");
    expect(useProfileStore.getState().completed).toBe(false);

    await user.click(screen.getByRole("radio", { name: /Metric/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("between 30 and 300 kg");
  });

  it("rejects inches of 12 or more", async () => {
    const user = userEvent.setup();
    render(<OnboardingDialog />);
    await user.click(screen.getByRole("button", { name: /Get started/ }));
    await user.click(screen.getByRole("radio", { name: /Imperial/ }));
    await user.clear(screen.getByLabelText("Height, inches"));
    await user.type(screen.getByLabelText("Height, inches"), "12");
    await user.click(screen.getByRole("button", { name: /Save and continue/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("3 ft 11.3 in and 7 ft 6.5 in");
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
