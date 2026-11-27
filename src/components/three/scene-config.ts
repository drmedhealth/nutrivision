"use client";

import { useReducedMotion } from "framer-motion";
import { useTheme } from "next-themes";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";

export type EffectiveQuality = "high" | "low" | "off";

/** Resolve the 3D quality from the user setting, FPS auto-downgrade and reduced motion. */
export function useEffectiveQuality(): EffectiveQuality {
  const quality = useSettingsStore((s) => s.quality);
  const downgraded = useUIStore((s) => s.autoDowngraded);
  if (quality === "off") return "off";
  if (quality === "low") return "low";
  if (quality === "high") return "high";
  return downgraded ? "low" : "high";
}

export function useSceneMotion(): { reduced: boolean } {
  return { reduced: Boolean(useReducedMotion()) };
}

export interface ScenePalette {
  dark: boolean;
  background: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  orb: string;
  ring: string;
  ambient: number;
  key: number;
  emissive: number;
  bloom: boolean;
}

const DARK: ScenePalette = {
  dark: true,
  background: "#0b0f0a",
  protein: "#a3e635",
  carbs: "#fb923c",
  fat: "#facc15",
  fiber: "#2dd4bf",
  orb: "#a3e635",
  ring: "#ecfccb",
  ambient: 0.35,
  key: 1.4,
  emissive: 0.55,
  bloom: true,
};

const LIGHT: ScenePalette = {
  dark: false,
  background: "#f5f7f0",
  protein: "#65a30d",
  carbs: "#ea580c",
  fat: "#ca8a04",
  fiber: "#0d9488",
  orb: "#84cc16",
  ring: "#3f6212",
  ambient: 0.9,
  key: 1.6,
  emissive: 0.08,
  bloom: false,
};

/** Solid-colour palette for 3D scenes that tracks the active theme. */
export function useScenePalette(): ScenePalette {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === "light" ? LIGHT : DARK;
}
