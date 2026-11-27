import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_PROFILE, ProfileSchema, type Profile } from "@/lib/schemas";

interface ProfileState {
  profile: Profile;
  /** True once the user has saved their profile at least once. */
  completed: boolean;
  /** The first-run welcome was finished or skipped (don't show it again). */
  onboardingDone: boolean;
  /** Daily water goal override in ml; null = computed from the profile. */
  waterGoalMl: number | null;
  saveProfile: (profile: Profile) => void;
  resetProfile: () => void;
  /** Update body weight only (e.g. from the weight log); targets follow. */
  setWeight: (kg: number) => void;
  setOnboardingDone: (done: boolean) => void;
  setWaterGoal: (ml: number | null) => void;
}

export const PROFILE_STORAGE_KEY = "nutrivision.profile.v1";

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: DEFAULT_PROFILE,
      completed: false,
      onboardingDone: false,
      waterGoalMl: null,
      saveProfile: (profile) =>
        set({ profile: ProfileSchema.parse(profile), completed: true, onboardingDone: true }),
      resetProfile: () => set({ profile: DEFAULT_PROFILE, completed: false }),
      setWeight: (kg) =>
        set((s) => {
          const next = ProfileSchema.safeParse({ ...s.profile, weightKg: kg });
          return next.success ? { profile: next.data } : s;
        }),
      setOnboardingDone: (onboardingDone) => set({ onboardingDone }),
      setWaterGoal: (ml) =>
        set({ waterGoalMl: ml === null ? null : Math.min(8000, Math.max(500, Math.round(ml))) }),
    }),
    {
      name: PROFILE_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ profile, completed, onboardingDone, waterGoalMl }) => ({
        profile,
        completed,
        onboardingDone,
        waterGoalMl,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ProfileState>;
        const parsed = ProfileSchema.safeParse({ ...DEFAULT_PROFILE, ...(p.profile ?? {}) });
        const completed = Boolean(p.completed);
        return {
          ...current,
          completed,
          // Profiles saved before onboarding existed count as onboarded.
          onboardingDone: Boolean(p.onboardingDone) || completed,
          waterGoalMl: typeof p.waterGoalMl === "number" ? p.waterGoalMl : null,
          profile: parsed.success ? parsed.data : DEFAULT_PROFILE,
        };
      },
    },
  ),
);
