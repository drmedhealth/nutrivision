"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { useEffectiveQuality, useScenePalette, useSceneMotion } from "./scene-config";

/**
 * Shared R3F canvas: theme background, lights, adaptive DPR, FPS monitoring
 * (auto-downgrades quality when the device struggles) and optional bloom.
 */
export function SceneCanvas({
  children,
  cameraZ = 6,
  label,
}: {
  children: React.ReactNode;
  cameraZ?: number;
  label: string;
}) {
  const quality = useEffectiveQuality();
  const palette = useScenePalette();
  const { reduced } = useSceneMotion();
  const setting = useSettingsStore((s) => s.quality);
  const setAutoDowngraded = useUIStore((s) => s.setAutoDowngraded);
  const high = quality === "high";

  return (
    <Canvas
      role="img"
      aria-label={label}
      dpr={high ? [1, 1.75] : [1, 1]}
      frameloop={reduced ? "demand" : "always"}
      camera={{ position: [0, 0, cameraZ], fov: 45 }}
      gl={{ antialias: high, powerPreference: "high-performance", alpha: false }}
    >
      <color attach="background" args={[palette.background]} />
      <ambientLight intensity={palette.ambient} />
      <directionalLight position={[4, 6, 5]} intensity={palette.key} />
      <pointLight position={[-5, -3, 2]} intensity={palette.dark ? 18 : 6} color={palette.carbs} />
      {setting === "auto" ? (
        <PerformanceMonitor
          flipflops={2}
          onDecline={() => setAutoDowngraded(true)}
          onFallback={() => setAutoDowngraded(true)}
        />
      ) : null}
      {children}
      {high && palette.bloom ? (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.9} luminanceThreshold={0.25} luminanceSmoothing={0.3} mipmapBlur />
        </EffectComposer>
      ) : null}
    </Canvas>
  );
}
