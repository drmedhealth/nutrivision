import { describe, expect, it, vi } from "vitest";
import { watchForUpdates } from "./register";

function fakeWorker() {
  const listeners: Record<string, () => void> = {};
  return {
    state: "installing",
    postMessage: vi.fn(),
    addEventListener: (t: string, fn: () => void) => (listeners[t] = fn),
    fire: (t: string) => listeners[t]?.(),
  };
}

describe("watchForUpdates", () => {
  it("prompts for a waiting update and reloads after SKIP_WAITING takes control", () => {
    const waiting = fakeWorker();
    const containerListeners: Record<string, () => void> = {};
    const container = {
      controller: {} as ServiceWorker,
      addEventListener: (t: string, fn: () => void) => (containerListeners[t] = fn),
    };
    const reg = { waiting, installing: null, addEventListener: vi.fn() };
    const onUpdate = vi.fn();
    const reload = vi.fn();
    watchForUpdates(
      reg as unknown as ServiceWorkerRegistration,
      container as unknown as ServiceWorkerContainer,
      onUpdate,
      reload,
    );
    expect(onUpdate).toHaveBeenCalledTimes(1);
    (onUpdate.mock.calls[0]?.[0] as () => void)();
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    containerListeners.controllerchange?.();
    containerListeners.controllerchange?.();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not prompt on the first install (no controller yet)", () => {
    const installing = fakeWorker();
    let found: () => void = () => undefined;
    const reg = {
      waiting: null,
      installing,
      addEventListener: (_t: string, fn: () => void) => (found = fn),
    };
    const onUpdate = vi.fn();
    watchForUpdates(
      reg as unknown as ServiceWorkerRegistration,
      { controller: null, addEventListener: vi.fn() } as unknown as ServiceWorkerContainer,
      onUpdate,
    );
    found();
    installing.state = "installed";
    installing.fire("statechange");
    expect(onUpdate).not.toHaveBeenCalled();
  });
});
