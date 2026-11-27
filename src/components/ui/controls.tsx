"use client";

import { motion } from "framer-motion";
import { useId } from "react";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";

interface Option<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Accessible name when `label` is an icon. */
  ariaLabel?: string;
}

/** Single-choice segmented control (radiogroup semantics, arrow-key navigation). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly Option<T>[];
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const layoutId = useId();
  const index = options.findIndex((o) => o.value === value);
  const move = (delta: number) => {
    const next = options[(index + delta + options.length) % options.length];
    if (next) onChange(next.value);
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex rounded-xl border border-border bg-surface-2 p-0.5", className)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          move(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.ariaLabel}
            tabIndex={active ? 0 : -1}
            onClick={() => {
              haptic();
              onChange(o.value);
            }}
            className={cn(
              "relative inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] font-medium transition-colors",
              size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3 text-sm",
              active ? "text-fg" : "text-fg-muted hover:text-fg",
            )}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-[10px] border border-border bg-surface-solid shadow-sm"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            ) : null}
            <span className="relative inline-flex items-center gap-1.5">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Multi-select chip (toggle button). */
export function Chip({
  pressed,
  onToggle,
  children,
}: {
  pressed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      aria-pressed={pressed}
      whileTap={{ scale: 0.95 }}
      onClick={() => {
        haptic();
        onToggle();
      }}
      className={cn(
        "inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors",
        pressed
          ? "border-accent bg-accent text-accent-fg"
          : "border-border-strong bg-surface-solid text-fg-muted hover:text-fg",
      )}
    >
      {children}
    </motion.button>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p id={`${id}-l`} className="text-sm font-medium text-fg">
          {label}
        </p>
        {description ? (
          <p id={`${id}-d`} className="text-xs text-fg-subtle">
            {description}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description ? `${id}-d` : undefined}
        onClick={() => {
          haptic();
          onChange(!checked);
        }}
        className={cn(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors",
          checked ? "border-accent bg-accent" : "border-border-strong bg-surface-2",
        )}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 600, damping: 35 }}
          className={cn(
            "block size-5 rounded-full shadow",
            checked ? "ml-6 bg-accent-fg" : "ml-1 bg-fg-subtle",
          )}
        />
      </button>
    </div>
  );
}
