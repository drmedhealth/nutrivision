import { seededRandom } from "@/lib/utils/random";

export const MACROS = ["protein", "carbs", "fat", "fiber"] as const;
export type Macro = (typeof MACROS)[number];

export interface BurstInput {
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface BurstLayout {
  count: number;
  /** Macro index per particle (0..3). */
  macro: Uint8Array;
  /** Explosion direction (unit vector) × distance, xyz per particle. */
  burst: Float32Array;
  /** Final ring position, xyz per particle. */
  target: Float32Array;
  scale: Float32Array;
  /** Per-ring arc length (radians) and radius for the settled torus arcs. */
  rings: { macro: Macro; radius: number; arc: number; grams: number }[];
}

export const RING_BASE_RADIUS = 1.05;
export const RING_GAP = 0.42;

/**
 * Pure layout for the "plate explodes into nutrients" animation. Particle
 * counts are proportional to grams, particle size grows with each macro's
 * grams, and each macro settles onto its own concentric ring as an arc whose
 * length is the macro's share of total grams.
 */
export function computeBurstLayout(input: BurstInput, budget: number, seed = 1): BurstLayout {
  const grams = MACROS.map((m) => Math.max(0, input[m]));
  const total = grams.reduce((a, b) => a + b, 0) || 1;
  const maxG = Math.max(...grams, 1);

  const counts = grams.map((g) => (g > 0 ? Math.max(8, Math.round((g / total) * budget)) : 0));
  const count = counts.reduce((a, b) => a + b, 0);

  const macro = new Uint8Array(count);
  const burst = new Float32Array(count * 3);
  const target = new Float32Array(count * 3);
  const scale = new Float32Array(count);
  const rand = seededRandom(seed);

  const rings = MACROS.map((m, i) => ({
    macro: m,
    radius: RING_BASE_RADIUS + i * RING_GAP,
    arc: Math.max(0.05, ((grams[i] ?? 0) / total) * Math.PI * 2),
    grams: grams[i] ?? 0,
  }));

  let p = 0;
  counts.forEach((n, mi) => {
    const ring = rings[mi];
    if (!ring) return;
    const size = 0.035 + 0.055 * Math.sqrt((grams[mi] ?? 0) / maxG);
    for (let j = 0; j < n; j++, p++) {
      macro[p] = mi;
      // Uniform direction on a sphere, pushed out 2–4.5 units.
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const dist = 2 + rand() * 2.5;
      burst[p * 3] = s * Math.cos(theta) * dist;
      burst[p * 3 + 1] = u * dist;
      burst[p * 3 + 2] = s * Math.sin(theta) * dist * 0.7;
      // Settle along the arc, starting at 12 o'clock and running clockwise.
      const a = Math.PI / 2 - (n > 1 ? j / (n - 1) : 0) * ring.arc;
      const jitter = (rand() - 0.5) * 0.06;
      target[p * 3] = Math.cos(a) * (ring.radius + jitter);
      target[p * 3 + 1] = Math.sin(a) * (ring.radius + jitter);
      target[p * 3 + 2] = (rand() - 0.5) * 0.08;
      scale[p] = size * (0.75 + rand() * 0.5);
    }
  });

  return { count, macro, burst, target, scale, rings };
}

/** Animation phases (seconds). */
export const TIMELINE = { pulse: 0.55, explode: 1.9, settle: 3.4 } as const;

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
