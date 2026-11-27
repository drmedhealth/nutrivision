"use client";

import { Skeleton } from "@/components/ui/misc";
import { useUIStore } from "@/stores/ui-store";

/**
 * Render children only after persisted settings have loaded from storage, so
 * users with a saved key never see a flash of demo-mode UI (the store's
 * default) before their real settings arrive.
 */
export function HydrationGate({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const hydrated = useUIStore((s) => s.hydrated);
  if (!hydrated) {
    return (
      <div aria-busy="true" aria-label="Loading">
        {fallback ?? <Skeleton className="h-64" />}
      </div>
    );
  }
  return children;
}
