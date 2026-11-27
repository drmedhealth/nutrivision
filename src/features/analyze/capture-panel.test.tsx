import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { CapturePanel } from "./capture-panel";

beforeAll(() => {
  // jsdom lacks these browser APIs.
  URL.createObjectURL ??= () => "blob:photo";
  URL.revokeObjectURL ??= () => undefined;
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q })) as never;
});

const photo = () => new File([new Uint8Array([1, 2, 3])], "meal.png", { type: "image/png" });

describe("CapturePanel", () => {
  beforeEach(() => {
    act(() => {
      useSettingsStore.setState({ demoMode: true, activeProvider: "anthropic" });
      useUIStore.setState({ settingsOpen: false });
    });
  });

  it("offers Take photo and Upload in demo mode, not only sample meals", () => {
    render(<CapturePanel onFile={vi.fn()} onSample={vi.fn()} />);
    expect(screen.getByRole("list", { name: "Sample meals" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Take photo/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Upload/ })).toBeInTheDocument();
  });

  it("holds a photo taken in demo mode and explains how to analyze it", async () => {
    const onFile = vi.fn();
    render(<CapturePanel onFile={onFile} onSample={vi.fn()} />);
    await userEvent.upload(screen.getByLabelText("Upload a meal photo"), photo());
    expect(onFile).not.toHaveBeenCalled();
    expect(screen.getByAltText("Your meal photo")).toBeInTheDocument();
    expect(screen.getByText(/Add an API key to analyze it/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Add API key/ }));
    expect(useSettingsStore.getState().demoMode).toBe(false);
    expect(useUIStore.getState().settingsOpen).toBe(true);
  });

  it("sends the photo straight to analysis when a provider is ready", async () => {
    act(() => {
      useSettingsStore.setState({ demoMode: false, activeProvider: "ollama" });
    });
    const onFile = vi.fn();
    render(<CapturePanel onFile={onFile} onSample={vi.fn()} />);
    await userEvent.upload(screen.getByLabelText("Upload a meal photo"), photo());
    expect(onFile).toHaveBeenCalledTimes(1);
  });

  it("shows a friendly error with an upload fallback when there is no camera", async () => {
    Object.defineProperty(window, "isSecureContext", { value: true, configurable: true });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(new DOMException("x", "NotFoundError")) },
    });
    render(<CapturePanel onFile={vi.fn()} onSample={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /Take photo/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/No camera was found/);
    const upload = screen.getByLabelText("Upload a meal photo") as HTMLInputElement;
    const click = vi.spyOn(upload, "click");
    await userEvent.click(screen.getByRole("button", { name: /Upload a photo instead/ }));
    expect(click).toHaveBeenCalled();
  });
});
