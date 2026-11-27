/**
 * Service worker registration with an explicit update step: when a new
 * version has installed and is waiting, `onUpdate` is called with a function
 * that activates it and reloads the page once it has taken control.
 */
export function watchForUpdates(
  reg: ServiceWorkerRegistration,
  container: Pick<ServiceWorkerContainer, "controller" | "addEventListener">,
  onUpdate: (apply: () => void) => void,
  reload: () => void = () => window.location.reload(),
): void {
  let reloading = false;
  const apply = (worker: ServiceWorker) => () => {
    container.addEventListener("controllerchange", () => {
      if (reloading) return;
      reloading = true;
      reload();
    });
    worker.postMessage({ type: "SKIP_WAITING" });
  };
  // Only an *update* needs a prompt; the very first install has no controller.
  if (reg.waiting && container.controller) onUpdate(apply(reg.waiting));
  reg.addEventListener("updatefound", () => {
    const worker = reg.installing;
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" && container.controller) onUpdate(apply(worker));
    });
  });
}
