"use client";

import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { Skeleton } from "@/components/ui/misc";
import { cn } from "@/lib/utils/cn";
import type { NutrientBurstProps } from "./nutrient-burst-scene";
import { useEffectiveQuality } from "./scene-config";

// WebGL scenes are client-only and code-split so they never block first paint.
const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});
const NutrientBurstScene = dynamic(() => import("./nutrient-burst-scene"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

function StaticFallback({ message }: { message: string }) {
  return (
    <div className="flex size-full items-center justify-center bg-surface-2 p-6 text-center text-sm text-fg-subtle">
      {message}
    </div>
  );
}

/** Sized by the caller (e.g. "absolute inset-0"); the R3F canvas fills it. */
function SceneFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("overflow-hidden", className ?? "relative size-full")}>{children}</div>;
}

export function LazyHeroScene({ className }: { className?: string }) {
  const quality = useEffectiveQuality();
  return (
    <SceneFrame className={className}>
      {quality === "off" ? (
        <StaticFallback message="3D is turned off. Turn it on in Settings → 3D quality." />
      ) : (
        <ErrorBoundary
          fallback={() => <StaticFallback message="3D preview unavailable on this device." />}
        >
          <HeroScene />
        </ErrorBoundary>
      )}
    </SceneFrame>
  );
}

export function LazyNutrientBurst({
  className,
  replayKey,
  ...macros
}: NutrientBurstProps & { className?: string; replayKey: number }) {
  const quality = useEffectiveQuality();
  return (
    <SceneFrame className={className}>
      {quality === "off" ? (
        <StaticFallback message="3D is off. Macro rings are shown below." />
      ) : (
        <ErrorBoundary
          fallback={() => (
            <StaticFallback message="3D view unavailable. Macro rings are shown below." />
          )}
        >
          <NutrientBurstScene key={replayKey} {...macros} />
        </ErrorBoundary>
      )}
    </SceneFrame>
  );
}
