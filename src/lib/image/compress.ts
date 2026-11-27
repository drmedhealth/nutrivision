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
export const THUMBNAIL_OPTIONS: CompressOptions = {
  maxDimension: THUMBNAIL_DIMENSION,
  quality: 0.7,
  maxBytes: 40_000,
};

export const UNSUPPORTED_IMAGE_MESSAGE =
  "This browser can't read that photo format (often HEIC or AVIF). Export it as JPEG or PNG, or take a screenshot of it, and try again.";

/** Raised when neither createImageBitmap nor an <img> element can decode the file. */
export class ImageDecodeError extends Error {
  constructor(message = UNSUPPORTED_IMAGE_MESSAGE) {
    super(message);
    this.name = "ImageDecodeError";
  }
}

/** HEIC/HEIF files often arrive with an empty MIME type (e.g. on Windows). */
export function looksLikeUnsupportedImage(file: { name?: string; type: string }): boolean {
  return !file.type && /\.(heic|heif|avif)$/i.test(file.name ?? "");
}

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

interface Decoded {
  image: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

async function decodeWithImageElement(source: Blob): Promise<Decoded> {
  const url = URL.createObjectURL(source);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("empty image");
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

/**
 * Decode once: createImageBitmap first (fast, honours EXIF orientation), then
 * an <img> element (some browsers decode formats only that way). If both fail
 * the format is unsupported here, so throw a friendly error.
 */
export async function decodeImage(source: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(source, { imageOrientation: "from-image" });
      return { image: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // fall through to the <img> path
    }
  }
  try {
    return await decodeWithImageElement(source);
  } catch {
    throw new ImageDecodeError();
  }
}

/** Draw onto a white canvas (transparent PNGs would turn black as JPEG) and encode. */
function encode(
  image: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  options: CompressOptions,
): { result: CompressedImage; canvas: HTMLCanvasElement } {
  const { maxDimension = DEFAULT_MAX_DIMENSION, quality = 0.82, maxBytes = 900_000 } = options;
  const { width, height } = fitWithin(srcWidth, srcHeight, maxDimension);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, width, height);

  let q = quality;
  let dataUrl = canvas.toDataURL("image/jpeg", q);
  let base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  while (base64ByteLength(base64) > maxBytes && q > 0.4) {
    q -= 0.12;
    dataUrl = canvas.toDataURL("image/jpeg", q);
    base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  }
  return {
    canvas,
    result: {
      base64,
      mediaType: "image/jpeg",
      dataUrl,
      width,
      height,
      bytes: base64ByteLength(base64),
    },
  };
}

export async function compressImage(
  source: Blob,
  options: CompressOptions = {},
): Promise<CompressedImage> {
  if (!source.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const decoded = await decodeImage(source);
  try {
    return encode(decoded.image, decoded.width, decoded.height, options).result;
  } finally {
    decoded.close();
  }
}

/**
 * Compress for the model and make a thumbnail from the already-downscaled
 * canvas, so the full-resolution photo is decoded only once.
 */
export async function compressWithThumbnail(
  source: Blob,
  options: CompressOptions = {},
  thumbOptions: CompressOptions = THUMBNAIL_OPTIONS,
): Promise<{ image: CompressedImage; thumbnail: CompressedImage }> {
  if (!source.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const decoded = await decodeImage(source);
  try {
    const main = encode(decoded.image, decoded.width, decoded.height, options);
    const thumb = encode(main.canvas, main.result.width, main.result.height, thumbOptions);
    return { image: main.result, thumbnail: thumb.result };
  } finally {
    decoded.close();
  }
}
