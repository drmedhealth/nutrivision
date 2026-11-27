"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useEffect, useRef, useState } from "react";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { useEffectiveQuality, useScenePalette, useSceneMotion } from "./scene-config";
import { installThreeConsoleFilter } from "./three-console";

installThreeConsoleFilter();

/** True while the element is on screen and the tab is visible. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>): boolean {
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  useEffect(() => {
    const onChange = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return inView && pageVisible;
}

/**
 * Shared R3F canvas: theme background, lights, adaptive DPR and FPS monitoring
 * (auto-downgrades quality when the device struggles). The render loop stops
 * while the canvas is scrolled off screen or the tab is hidden. Bloom glow is
 * added on high quality in dark mode (3D-only; the UI stays solid-colour).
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
  const frame = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(frame);

  return (
    <div ref={frame} className="size-full">
      <Canvas
        role="img"
        aria-label={label}
        dpr={high ? [1, 1.75] : [1, 1]}
        frameloop={!onScreen ? "never" : reduced ? "demand" : "always"}
        camera={{ position: [0, 0, cameraZ], fov: 45 }}
        gl={{ antialias: high, powerPreference: "high-performance", alpha: false }}
      >
        <color attach="background" args={[palette.background]} />
        <ambientLight intensity={palette.ambient} />
        <directionalLight position={[4, 6, 5]} intensity={palette.key} />
        <pointLight
          position={[-5, -3, 2]}
          intensity={palette.dark ? 18 : 6}
          color={palette.carbs}
        />
        {setting === "auto" ? (
          <PerformanceMonitor
            flipflops={2}
            onDecline={() => setAutoDowngraded(true)}
            onFallback={() => setAutoDowngraded(true)}
          />
        ) : null}
        {children}
        {high && palette.dark ? (
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.9} luminanceThreshold={0.25} luminanceSmoothing={0.3} mipmapBlur />
          </EffectComposer>
        ) : null}
      </Canvas>
    </div>
  );
}
