/**
 * Camera helpers shared by the capture panel and the webcam dialog. Kept free
 * of React so the fallback and error rules are unit-testable.
 */

/** Preferred constraints: rear camera, high resolution. */
export const PREFERRED_VIDEO: MediaTrackConstraints = {
  facingMode: { ideal: "environment" },
  width: { ideal: 1920 },
  height: { ideal: 1080 },
};

/** Error name of a getUserMedia failure (DOMException is not an Error in every engine). */
function errorName(err: unknown): string {
  const name = (err as { name?: unknown } | null)?.name;
  return typeof name === "string" ? name : "";
}

/** Errors where a plain `{ video: true }` request may still succeed. */
const RETRYABLE = new Set([
  "OverconstrainedError",
  "ConstraintNotSatisfiedError",
  "NotReadableError",
]);

/**
 * Open a camera stream. A specific `deviceId` is used as-is; otherwise the
 * preferred constraints are tried first and, if the device can't satisfy them,
 * the request is retried with `{ video: true }`.
 */
export async function openCameraStream(
  getUserMedia: (c: MediaStreamConstraints) => Promise<MediaStream>,
  deviceId?: string,
): Promise<MediaStream> {
  if (deviceId) return getUserMedia({ video: { deviceId: { exact: deviceId } }, audio: false });
  try {
    return await getUserMedia({ video: PREFERRED_VIDEO, audio: false });
  } catch (err) {
    if (RETRYABLE.has(errorName(err))) return getUserMedia({ video: true, audio: false });
    throw err;
  }
}

/** Human-readable message for a camera failure, with a next step. */
export function cameraErrorMessage(err: unknown, secure = true): string {
  if (!secure)
    return "The camera only works on a secure (https) connection. Upload a photo instead.";
  const name = errorName(err);
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
    case "PermissionDeniedError":
      return "Camera permission was denied. Allow camera access in your browser settings, or upload a photo instead.";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return "No camera was found on this device. Upload a photo instead.";
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return "The camera is busy or unavailable (another app may be using it). Close other apps using the camera and try again, or upload a photo instead.";
    case "NotSupportedError":
      return "Camera access isn't supported in this browser. Upload a photo instead.";
    default:
      return "Could not start the camera. Upload a photo instead.";
  }
}

/**
 * Phones and tablets get the native camera via `<input capture>`. Devices that
 * also have a mouse or touchpad (touch laptops) get the live webcam dialog,
 * because desktop browsers ignore `capture` and would only open a file picker.
 */
export function prefersNativeCapture(matchMedia: (q: string) => { matches: boolean }): boolean {
  return matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches;
}
