import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { PROVIDERS } from "@/lib/ai/providers";
import { useSettingsStore } from "@/stores/settings-store";
import { ModelPicker } from "./settings-drawer";

const model = () => useSettingsStore.getState().configs.anthropic.model;

describe("ModelPicker", () => {
  beforeEach(() => {
    useSettingsStore.getState().resetConfig("anthropic");
  });

  it("lists every known model plus a custom option", () => {
    render(<ModelPicker id="anthropic" />);
    const select = screen.getByLabelText("Model") as HTMLSelectElement;
    const values = Array.from(select.options).map((o) => o.value);
    expect(values).toEqual([...PROVIDERS.anthropic.modelOptions.map((o) => o.id), "__custom__"]);
    expect(select.value).toBe(PROVIDERS.anthropic.defaultModel);
    expect(screen.queryByLabelText("Custom model id")).toBeNull();
  });

  it("switches to another listed model", () => {
    render(<ModelPicker id="anthropic" />);
    fireEvent.change(screen.getByLabelText("Model"), { target: { value: "claude-sonnet-5-5" } });
    expect(model()).toBe("claude-sonnet-5-5");
  });

  it("accepts a custom model id", () => {
    render(<ModelPicker id="anthropic" />);
    fireEvent.change(screen.getByLabelText("Model"), { target: { value: "__custom__" } });
    const input = screen.getByLabelText("Custom model id");
    fireEvent.change(input, { target: { value: "claude-opus-5" } });
    expect(model()).toBe("claude-opus-5");
    expect((screen.getByLabelText("Model") as HTMLSelectElement).value).toBe("__custom__");
  });
});
