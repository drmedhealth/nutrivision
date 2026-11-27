"use client";

import { Skeleton } from "@/components/ui/misc";
import { useUIStore } from "@/stores/ui-store";
import { ProfileForm } from "./profile-form";

/** Waits for the persisted profile to load so the form starts from saved values. */
export function ProfilePage() {
  const hydrated = useUIStore((s) => s.hydrated);
  if (!hydrated) {
    return (
      <div
        className="grid gap-6 lg:grid-cols-[1fr_380px]"
        aria-busy="true"
        aria-label="Loading profile"
      >
        <Skeleton className="h-[520px]" />
        <Skeleton className="h-80" />
      </div>
    );
  }
  return <ProfileForm />;
}
