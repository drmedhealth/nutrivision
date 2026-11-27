import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_PROFILE, ProfileSchema, type Profile } from "@/lib/schemas";

interface ProfileState {
  profile: Profile;
  /** True once the user has saved their profile at least once. */
  completed: boolean;
  saveProfile: (profile: Profile) => void;
  resetProfile: () => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: DEFAULT_PROFILE,
      completed: false,
      saveProfile: (profile) => set({ profile: ProfileSchema.parse(profile), completed: true }),
      resetProfile: () => set({ profile: DEFAULT_PROFILE, completed: false }),
    }),
    {
      name: "nutrivision.profile.v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ProfileState>;
        const parsed = ProfileSchema.safeParse({ ...DEFAULT_PROFILE, ...(p.profile ?? {}) });
        return {
          ...current,
          completed: Boolean(p.completed),
          profile: parsed.success ? parsed.data : DEFAULT_PROFILE,
        };
      },
    },
  ),
);
