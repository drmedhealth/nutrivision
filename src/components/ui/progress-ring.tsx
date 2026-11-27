"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Animated SVG ring. Colour comes from a CSS variable so it adapts to the theme. */
export function ProgressRing({
  value,
  max,
  size = 96,
  stroke = 10,
  color,
  label,
  valueLabel,
  sublabel,
  warnOver = false,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  /** CSS colour, e.g. "var(--protein)". */
  color: string;
  label: string;
  valueLabel: string;
  sublabel?: string;
  /** Turn the ring red when value exceeds max (use for limits, not goals). */
  warnOver?: boolean;
}) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const over = warnOver && max > 0 && value > max;
  return (
    <figure className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`${label}: ${valueLabel}${sublabel ? ` ${sublabel}` : ""}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--surface-2)"
            strokeWidth={stroke}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={over ? "var(--danger)" : color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            initial={reduce ? false : { strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - pct) }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center"
          aria-hidden="true"
        >
          <span className="text-sm font-semibold text-fg tabular-nums">{valueLabel}</span>
          {sublabel ? <span className="text-[10px] text-fg-subtle">{sublabel}</span> : null}
        </div>
      </div>
      <figcaption className="text-xs font-medium text-fg-muted">{label}</figcaption>
    </figure>
  );
}
