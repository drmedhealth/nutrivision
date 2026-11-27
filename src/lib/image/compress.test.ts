import { afterEach, describe, expect, it, vi } from "vitest";
import { base64ByteLength, compressImage, fitWithin } from "./compress";

describe("fitWithin", () => {
  it("downscales the longest side and preserves aspect ratio", () => {
    expect(fitWithin(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
    expect(fitWithin(3000, 4000, 1280)).toEqual({ width: 960, height: 1280 });
  });

  it("never upscales", () => {
    expect(fitWithin(800, 600, 1280)).toEqual({ width: 800, height: 600 });
  });

  it("rejects empty images", () => {
    expect(() => fitWithin(0, 100, 1280)).toThrow();
  });
});

describe("base64ByteLength", () => {
  it("accounts for padding", () => {
    expect(base64ByteLength(btoa("abc"))).toBe(3);
    expect(base64ByteLength(btoa("abcd"))).toBe(4);
    expect(base64ByteLength(btoa("abcde"))).toBe(5);
  });
});

describe("compressImage", () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubCanvas(sizes: number[]) {
    const drawImage = vi.fn();
    const qualities: number[] = [];
    let call = 0;
    const realCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      if (tag !== "canvas") return realCreate(tag);
      const canvas = realCreate("canvas") as HTMLCanvasElement;
      canvas.getContext = vi.fn(() => ({
        drawImage,
        imageSmoothingQuality: "low",
      })) as unknown as HTMLCanvasElement["getContext"];
      canvas.toDataURL = vi.fn((_type?: string, q?: number) => {
        qualities.push(q ?? 1);
        const bytes = sizes[Math.min(call++, sizes.length - 1)] ?? 10;
        return `data:image/jpeg;base64,${btoa("x".repeat(bytes))}`;
      });
      return canvas;
    });
    return { drawImage, qualities };
  }

  it("rejects non-image files", async () => {
    await expect(compressImage(new Blob(["hi"], { type: "text/plain" }))).rejects.toThrow(/image/);
  });

  it("downscales via canvas and re-encodes as JPEG under the byte budget", async () => {
    const close = vi.fn();
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => ({ width: 4000, height: 2000, close })),
    );
    const { drawImage, qualities } = stubCanvas([2000, 1500, 900]);

    const out = await compressImage(new Blob(["x"], { type: "image/png" }), {
      maxDimension: 1000,
      maxBytes: 1000,
    });

    expect(out.width).toBe(1000);
    expect(out.height).toBe(500);
    expect(out.mediaType).toBe("image/jpeg");
    expect(out.bytes).toBeLessThanOrEqual(1000);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1000, 500);
    expect(qualities[1]).toBeLessThan(qualities[0] ?? 1);
    expect(close).toHaveBeenCalled();
  });
});
