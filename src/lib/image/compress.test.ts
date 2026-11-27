import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ImageDecodeError,
  base64ByteLength,
  compressImage,
  compressWithThumbnail,
  fitWithin,
  looksLikeUnsupportedImage,
} from "./compress";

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
    const fillRect = vi.fn();
    const fills: string[] = [];
    const qualities: number[] = [];
    let call = 0;
    const realCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      if (tag !== "canvas") return realCreate(tag);
      const canvas = realCreate("canvas") as HTMLCanvasElement;
      const ctx = {
        drawImage,
        fillRect: vi.fn((...args: number[]) => {
          fills.push(ctx.fillStyle);
          fillRect(...args);
        }),
        fillStyle: "#000000",
        imageSmoothingQuality: "low",
      };
      canvas.getContext = vi.fn(() => ctx) as unknown as HTMLCanvasElement["getContext"];
      canvas.toDataURL = vi.fn((_type?: string, q?: number) => {
        qualities.push(q ?? 1);
        const bytes = sizes[Math.min(call++, sizes.length - 1)] ?? 10;
        return `data:image/jpeg;base64,${btoa("x".repeat(bytes))}`;
      });
      return canvas;
    });
    return { drawImage, fillRect, fills, qualities };
  }

  it("paints a white background so transparent PNGs don't turn black", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => ({ width: 100, height: 100, close: vi.fn() })),
    );
    const { fillRect, fills, drawImage } = stubCanvas([10]);
    await compressImage(new Blob(["x"], { type: "image/png" }));
    expect(fills[0]).toBe("#ffffff");
    expect(fillRect).toHaveBeenCalledWith(0, 0, 100, 100);
    expect(fillRect.mock.invocationCallOrder[0]).toBeLessThan(
      drawImage.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("decodes the photo once and builds the thumbnail from the compressed canvas", async () => {
    const bitmap = vi.fn(async () => ({ width: 4000, height: 3000, close: vi.fn() }));
    vi.stubGlobal("createImageBitmap", bitmap);
    const { drawImage } = stubCanvas([10]);
    const out = await compressWithThumbnail(new Blob(["x"], { type: "image/jpeg" }));
    expect(bitmap).toHaveBeenCalledTimes(1);
    expect(out.image.width).toBe(1280);
    expect(out.thumbnail.width).toBe(320);
    expect(drawImage.mock.calls[1]?.[0]).toBeInstanceOf(HTMLCanvasElement);
  });

  it("falls back to <img> decoding, then reports unsupported formats clearly", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => {
        throw new DOMException("bad", "InvalidStateError");
      }),
    );
    const decode = vi.fn(async () => {
      throw new DOMException("no", "EncodingError");
    });
    Object.defineProperty(HTMLImageElement.prototype, "decode", {
      value: decode,
      configurable: true,
    });
    vi.stubGlobal(
      "URL",
      Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: vi.fn() }),
    );
    try {
      await expect(compressImage(new Blob(["x"], { type: "image/heic" }))).rejects.toBeInstanceOf(
        ImageDecodeError,
      );
      expect(decode).toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
    }
  });

  it("recognises HEIC files with no MIME type", () => {
    expect(looksLikeUnsupportedImage({ name: "IMG_0001.HEIC", type: "" })).toBe(true);
    expect(looksLikeUnsupportedImage({ name: "a.jpg", type: "image/jpeg" })).toBe(false);
  });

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
