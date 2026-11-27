/**
 * Client-side image downscaling + JPEG compression before sending to a vision
 * model. Keeps requests small (faster, cheaper) and strips EXIF metadata such
 * as GPS location, because canvas re-encoding drops it.
 */

export interface CompressedImage {
  /** Base64 payload without the `data:` prefix. */
  base64: string;
  mediaType: "image/jpeg";
  dataUrl: string;
  width: number;
  height: number;
  bytes: number;
}

export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  /** Re-encode at lower quality until under this many bytes (best effort). */
  maxBytes?: number;
}

export const DEFAULT_MAX_DIMENSION = 1280;
export const THUMBNAIL_DIMENSION = 320;

/** Fit (w, h) inside a square of `max` while preserving aspect ratio. Never upscales. */
export function fitWithin(
  width: number,
  height: number,
  max: number,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) throw new Error("Image has no dimensions");
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Bytes represented by a base64 string (ignoring padding). */
export function base64ByteLength(b64: string): number {
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

async function loadBitmap(
  source: Blob,
): Promise<{ image: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    const bmp = await createImageBitmap(source, { imageOrientation: "from-image" });
    return { image: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
  }
  const url = URL.createObjectURL(source);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return {
      image: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => undefined,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressImage(
  source: Blob,
  options: CompressOptions = {},
): Promise<CompressedImage> {
  if (!source.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const { maxDimension = DEFAULT_MAX_DIMENSION, quality = 0.82, maxBytes = 900_000 } = options;

  const bitmap = await loadBitmap(source);
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, maxDimension);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not supported in this browser.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap.image, 0, 0, width, height);

    let q = quality;
    let dataUrl = canvas.toDataURL("image/jpeg", q);
    let base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    while (base64ByteLength(base64) > maxBytes && q > 0.4) {
      q -= 0.12;
      dataUrl = canvas.toDataURL("image/jpeg", q);
      base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    }
    return {
      base64,
      mediaType: "image/jpeg",
      dataUrl,
      width,
      height,
      bytes: base64ByteLength(base64),
    };
  } finally {
    bitmap.close();
  }
}
