import { setConsoleFunction } from "three";

/**
 * @react-three/fiber 9 still creates a THREE.Clock for its render loop, which
 * three r183+ reports as deprecated on every canvas mount. The warning is not
 * actionable from app code, so drop exactly that message and forward the rest.
 */
export const IGNORED_THREE_WARNINGS = [/^THREE\.Clock: This module has been deprecated/];

export function filterThreeMessage(message: string): boolean {
  return !IGNORED_THREE_WARNINGS.some((re) => re.test(message));
}

let installed = false;

export function installThreeConsoleFilter(): void {
  if (installed) return;
  installed = true;
  setConsoleFunction((type, message, ...params) => {
    if (!filterThreeMessage(message)) return;
    if (type === "error") console.error(message, ...params);
    else if (type === "warn") console.warn(message, ...params);
    // three's informational "log" messages are dropped in the app.
  });
}
