"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { useProfileStore } from "@/stores/profile-store";
import { useUIStore } from "@/stores/ui-store";

/** Shown next to scores and targets until the user has saved their own profile. */
export function DefaultProfileNotice({ className }: { className?: string }) {
  const hydrated = useUIStore((s) => s.hydrated);
  const completed = useProfileStore((s) => s.completed);
  if (!hydrated || completed) return null;
  return (
    <p
      role="note"
      className={cn(
        "flex items-center gap-2 rounded-xl bg-accent-2-soft px-3 py-2 text-xs text-fg",
        className,
      )}
    >
      <UserRound className="size-4 shrink-0 text-accent-2" aria-hidden="true" />
      <span>
        Using a default profile.{" "}
        <Link href="/profile/" className="font-medium underline underline-offset-2">
          Set up yours
        </Link>{" "}
        for personal targets and scores.
      </span>
    </p>
  );
}
