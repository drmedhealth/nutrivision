#!/usr/bin/env node
/**
 * Generates the NutriVision icon set locally (no external assets or deps):
 * PWA PNGs, a maskable icon, an Apple touch icon, a favicon.ico and an SVG icon.
 * Shapes are rasterised with 4×4 supersampling and encoded with node:zlib.
 *
 *   npm run icons
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const COLORS = {
  bg: [17, 24, 16],
  lime: [163, 230, 53],
  orange: [251, 146, 60],
  leaf: [74, 222, 128],
  ring: [236, 252, 203],
};

/** Signed-distance style shape tests in a unit (0..1) coordinate space. */
function roundedRect(x, y, r) {
  const qx = Math.abs(x - 0.5) - (0.5 - r);
  const qy = Math.abs(y - 0.5) - (0.5 - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  return outside + Math.min(Math.max(qx, qy), 0) - r <= 0;
}
const circle = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const ring = (x, y, cx, cy, r, w) => {
  const d = Math.hypot(x - cx, y - cy);
  return d <= r + w / 2 && d >= r - w / 2;
};
/** Leaf = intersection of two offset circles. */
const leaf = (x, y, cx, cy, s) =>
  circle(x, y, cx - s * 0.35, cy + s * 0.35, s) && circle(x, y, cx + s * 0.35, cy - s * 0.35, s);

function paint(x, y, { maskable }) {
  // Maskable icons keep content inside the 80% safe zone and fill the full square.
  const scale = maskable ? 0.72 : 0.86;
  const u = (x - 0.5) / scale + 0.5;
  const v = (y - 0.5) / scale + 0.5;
  if (!maskable && !roundedRect(x, y, 0.22)) return null;
  if (leaf(u, v, 0.66, 0.3, 0.13)) return COLORS.leaf;
  if (circle(u, v, 0.47, 0.55, 0.25)) return COLORS.lime;
  if (ring(u, v, 0.47, 0.55, 0.34, 0.035)) return COLORS.ring;
  if (circle(u, v, 0.79, 0.72, 0.075)) return COLORS.orange;
  if (circle(u, v, 0.2, 0.33, 0.05)) return COLORS.orange;
  return COLORS.bg;
}

function render(size, opts = {}) {
  const ss = 4;
  const px = Buffer.alloc(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0;
      for (let sj = 0; sj < ss; sj++) {
        for (let si = 0; si < ss; si++) {
          const c = paint((i + (si + 0.5) / ss) / size, (j + (sj + 0.5) / ss) / size, opts);
          if (c) {
            r += c[0];
            g += c[1];
            b += c[2];
            a += 255;
          }
        }
      }
      const n = ss * ss;
      const o = (j * size + i) * 4;
      const cov = a / n;
      px[o] = cov ? Math.round((r / n) * (255 / cov)) : 0;
      px[o + 1] = cov ? Math.round((g / n) * (255 / cov)) : 0;
      px[o + 2] = cov ? Math.round((b / n) * (255 / cov)) : 0;
      px[o + 3] = Math.round(cov);
    }
  }
  return encodePng(size, size, px);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
function encodeIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + pngs.length * 16;
  const entries = pngs.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size;
    e[1] = size >= 256 ? 0 : size;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${hex(COLORS.bg)}"/><g transform="translate(4.5 4.5) scale(0.86)"><circle cx="30" cy="35.2" r="21.8" fill="none" stroke="${hex(COLORS.ring)}" stroke-width="2.2"/><circle cx="30" cy="35.2" r="16" fill="${hex(COLORS.lime)}"/><circle cx="50.6" cy="46" r="4.8" fill="${hex(COLORS.orange)}"/><circle cx="12.8" cy="21" r="3.2" fill="${hex(COLORS.orange)}"/><path d="M36 26 C36 16 44 12 50 12 C50 20 46 26 36 26Z" fill="${hex(COLORS.leaf)}"/></g></svg>\n`;

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon-192.png", render(192));
writeFileSync("public/icons/icon-512.png", render(512));
writeFileSync("public/icons/maskable-512.png", render(512, { maskable: true }));
writeFileSync("src/app/apple-icon.png", render(180, { maskable: true }));
writeFileSync("src/app/icon.svg", SVG);
writeFileSync("public/icons/icon.svg", SVG);
writeFileSync(
  "src/app/favicon.ico",
  encodeIco([16, 32, 48].map((size) => ({ size, data: render(size) }))),
);
console.warn("Icons written to public/icons and src/app");
