"use client";

import { useMemo } from "react";
import { computeTargets } from "@/lib/nutrition/targets";
import type { DailyTargets } from "@/lib/schemas";
import { useProfileStore } from "@/stores/profile-store";

export function useTargets(): DailyTargets {
  const profile = useProfileStore((s) => s.profile);
  return useMemo(() => computeTargets(profile), [profile]);
}
