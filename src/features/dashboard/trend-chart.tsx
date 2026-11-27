"use client";

import { motion, useReducedMotion } from "framer-motion";
import { TrendingUp } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { macroEnergy } from "@/lib/nutrition/totals";
import { shortWeekday } from "@/lib/utils/date";
import type { DaySummary } from "./use-log";

const W = 960;
const H = 300;
const PAD = { top: 16, right: 12, bottom: 28, left: 44 };
const SERIES = [
  { key: "protein", label: "Protein", color: "var(--protein)" },
  { key: "carbs", label: "Carbs", color: "var(--carbs)" },
  { key: "fat", label: "Fat", color: "var(--fat)" },
] as const;

function niceMax(v: number): number {
  const step = v > 2000 ? 1000 : 500;
  return Math.max(step, Math.ceil(v / step) * step);
}

/** Daily calories as stacked macro-energy bars against the daily target. */
export function TrendChart({
  week,
  target,
  action,
}: {
  week: DaySummary[];
  target: number;
  action?: React.ReactNode;
}) {
  const long = week.length > 10;
  const dayLabel = (day: string, i: number) =>
    long
      ? i % 5 === 0 || i === week.length - 1
        ? String(Number(day.slice(8)))
        : ""
      : shortWeekday(day);
  const reduce = useReducedMotion();
  const data = week.map((d) => ({
    day: d.day,
    kcal: d.totals.calories,
    energy: macroEnergy(d.totals),
  }));
  const max = niceMax(
    Math.max(target * 1.15, ...data.map((d) => Math.max(d.kcal, d.energy.total))),
  );
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const band = innerW / data.length;
  const barW = Math.min(40, band * 0.56);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, max / 2, max];
  const logged = data.filter((d) => d.kcal > 0);
  const avg = logged.length
    ? Math.round(logged.reduce((a, d) => a + d.kcal, 0) / logged.length)
    : 0;

  return (
    <Card>
      <CardHeader
        icon={<TrendingUp className="size-5" aria-hidden="true" />}
        title={`${week.length}-day trend`}
        description={
          logged.length
            ? `Average ${avg.toLocaleString()} kcal on logged days · target ${target.toLocaleString()}`
            : "Log meals to see your trend"
        }
        action={action}
      />
      <ul className="mb-2 flex flex-wrap gap-4 text-xs text-fg-muted" aria-hidden="true">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-fg-muted" />
          Target
        </li>
      </ul>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Calories over ${week.length} days. ${data.map((d) => `${shortWeekday(d.day)} ${Math.round(d.kcal)} kcal`).join(", ")}. Daily target ${target} kcal.`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" />
            <text
              x={PAD.left - 8}
              y={y(t)}
              dy="0.32em"
              textAnchor="end"
              fontSize="11"
              fill="var(--fg-subtle)"
            >
              {t >= 1000 ? `${(t / 1000).toFixed(t % 1000 ? 1 : 0)}k` : t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = PAD.left + band * i + band / 2;
          let acc = 0;
          return (
            <g key={d.day}>
              {SERIES.map((s, si) => {
                const v = d.energy[s.key];
                if (v <= 0) return null;
                const y0 = y(acc);
                acc += v;
                const y1 = y(acc);
                const isTop = SERIES.slice(si + 1).every((n) => d.energy[n.key] <= 0);
                return (
                  <motion.rect
                    key={s.key}
                    x={cx - barW / 2}
                    width={barW}
                    rx={isTop ? 4 : 0}
                    fill={s.color}
                    initial={reduce ? false : { y: y(0), height: 0 }}
                    animate={{ y: y1, height: Math.max(0, y0 - y1) }}
                    transition={{ duration: 0.7, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  />
                );
              })}
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">
                {dayLabel(d.day, i)}
              </text>
            </g>
          );
        })}
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={y(target)}
          y2={y(target)}
          stroke="var(--fg-muted)"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
      </svg>
      {/* sr-only on a wrapper: a <table> ignores the 1px width and widens the page on small screens. */}
      <div className="sr-only">
        <table>
          <caption>Daily calories and macros, {week.length} days</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">kcal</th>
              <th scope="col">Protein g</th>
              <th scope="col">Carbs g</th>
              <th scope="col">Fat g</th>
            </tr>
          </thead>
          <tbody>
            {week.map((d) => (
              <tr key={d.day}>
                <th scope="row">{d.day}</th>
                <td>{Math.round(d.totals.calories)}</td>
                <td>{Math.round(d.totals.protein_g)}</td>
                <td>{Math.round(d.totals.carbs_g)}</td>
                <td>{Math.round(d.totals.fat_g)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
