import { describe, expect, it, vi } from "vitest";
import {
  PREFERRED_VIDEO,
  cameraErrorMessage,
  openCameraStream,
  prefersNativeCapture,
} from "./camera";

const stream = {} as MediaStream;
const domError = (name: string) => new DOMException("x", name);

describe("openCameraStream", () => {
  it("asks for the rear camera at high resolution first", async () => {
    const gum = vi.fn().mockResolvedValue(stream);
    await expect(openCameraStream(gum)).resolves.toBe(stream);
    expect(gum).toHaveBeenCalledWith({ video: PREFERRED_VIDEO, audio: false });
  });

  it.each(["OverconstrainedError", "NotReadableError"])(
    "retries with { video: true } after %s",
    async (name) => {
      const gum = vi.fn().mockRejectedValueOnce(domError(name)).mockResolvedValueOnce(stream);
      await expect(openCameraStream(gum)).resolves.toBe(stream);
      expect(gum).toHaveBeenLastCalledWith({ video: true, audio: false });
    },
  );

  it("does not retry when permission is denied", async () => {
    const gum = vi.fn().mockRejectedValue(domError("NotAllowedError"));
    await expect(openCameraStream(gum)).rejects.toMatchObject({ name: "NotAllowedError" });
    expect(gum).toHaveBeenCalledTimes(1);
  });

  it("uses an exact device id when switching cameras", async () => {
    const gum = vi.fn().mockResolvedValue(stream);
    await openCameraStream(gum, "cam-2");
    expect(gum).toHaveBeenCalledWith({ video: { deviceId: { exact: "cam-2" } }, audio: false });
  });
});

describe("cameraErrorMessage", () => {
  it.each([
    ["NotAllowedError", /permission was denied/],
    ["NotFoundError", /No camera was found/],
    ["OverconstrainedError", /No camera was found/],
    ["NotReadableError", /busy or unavailable/],
    ["NotSupportedError", /isn't supported/],
    ["Weird", /Could not start the camera/],
  ])("explains %s with a next step", (name, re) => {
    const msg = cameraErrorMessage(domError(name));
    expect(msg).toMatch(re);
    expect(msg).toMatch(/upload a photo instead/i);
  });

  it("explains that an insecure page can't use the camera", () => {
    expect(cameraErrorMessage(null, false)).toMatch(/secure \(https\)/);
  });
});

describe("prefersNativeCapture", () => {
  const mm = (coarse: boolean, anyFine: boolean) => (q: string) => ({
    matches: q === "(pointer: coarse)" ? coarse : q === "(any-pointer: fine)" ? anyFine : false,
  });
  it("uses the native camera on phones", () =>
    expect(prefersNativeCapture(mm(true, false))).toBe(true));
  it("uses the webcam dialog on touch laptops", () =>
    expect(prefersNativeCapture(mm(true, true))).toBe(false));
  it("uses the webcam dialog on desktops", () =>
    expect(prefersNativeCapture(mm(false, true))).toBe(false));
});
