"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, type Group, type InstancedMesh, type Mesh, Object3D } from "three";
import { seededRandom } from "@/lib/utils/random";
import { SceneCanvas } from "./scene-canvas";
import {
  useEffectiveQuality,
  useScenePalette,
  useSceneMotion,
  type ScenePalette,
} from "./scene-config";

interface Orbiter {
  radius: number;
  speed: number;
  phase: number;
  tilt: number;
  y: number;
  scale: number;
  colorIndex: number;
}

function makeOrbiters(count: number): Orbiter[] {
  const rand = seededRandom(7);
  return Array.from({ length: count }, (_, i) => ({
    radius: 1.7 + rand() * 1.6,
    speed: (0.12 + rand() * 0.3) * (i % 2 ? 1 : -1),
    phase: rand() * Math.PI * 2,
    tilt: (rand() - 0.5) * 1.1,
    y: (rand() - 0.5) * 0.9,
    scale: 0.03 + rand() * 0.07,
    colorIndex: i % 4,
  }));
}

function Orbiters({
  palette,
  count,
  animate,
}: {
  palette: ScenePalette;
  count: number;
  animate: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useRef<Object3D | null>(null);
  const orbiters = useMemo(() => makeOrbiters(count), [count]);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const colors = [palette.protein, palette.carbs, palette.fat, palette.fiber];
    const c = new Color();
    orbiters.forEach((o, i) => m.setColorAt(i, c.set(colors[o.colorIndex] ?? palette.protein)));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [orbiters, palette]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const d = (dummy.current ??= new Object3D());
    const t = animate ? clock.getElapsedTime() : 0;
    orbiters.forEach((o, i) => {
      const a = o.phase + t * o.speed;
      d.position.set(
        Math.cos(a) * o.radius,
        o.y + Math.sin(a) * o.radius * o.tilt,
        Math.sin(a) * o.radius * 0.6,
      );
      d.scale.setScalar(o.scale);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial
        roughness={0.35}
        metalness={0.1}
        emissive="#ffffff"
        emissiveIntensity={palette.emissive * 0.3}
      />
    </instancedMesh>
  );
}

function FoodOrb({
  palette,
  animate,
  detail,
}: {
  palette: ScenePalette;
  animate: boolean;
  detail: number;
}) {
  const group = useRef<Group>(null);
  const shell = useRef<Mesh>(null);
  useFrame(({ clock, pointer }) => {
    const g = group.current;
    if (!g || !animate) return;
    const t = clock.getElapsedTime();
    g.rotation.y = t * 0.18 + pointer.x * 0.35;
    g.rotation.x = Math.sin(t * 0.3) * 0.12 - pointer.y * 0.25;
    g.position.y = Math.sin(t * 0.8) * 0.08;
    if (shell.current) shell.current.rotation.z = -t * 0.1;
  });
  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[1.15, detail]} />
        <meshStandardMaterial
          color={palette.orb}
          flatShading
          roughness={0.45}
          emissive={palette.orb}
          emissiveIntensity={palette.emissive * 0.6}
        />
      </mesh>
      <mesh ref={shell} scale={1.32}>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshBasicMaterial
          color={palette.ring}
          wireframe
          transparent
          opacity={palette.dark ? 0.22 : 0.3}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[1.85, 0.015, 8, 128]} />
        <meshBasicMaterial color={palette.ring} transparent opacity={0.5} />
      </mesh>
      <mesh position={[1.55, 0.95, 0.4]}>
        <sphereGeometry args={[0.2, 24, 24]} />
        <meshStandardMaterial
          color={palette.carbs}
          emissive={palette.carbs}
          emissiveIntensity={palette.emissive}
        />
      </mesh>
    </group>
  );
}

export default function HeroScene() {
  const palette = useScenePalette();
  const quality = useEffectiveQuality();
  const { reduced } = useSceneMotion();
  const animate = !reduced;
  return (
    <SceneCanvas
      label="Animated 3D food orb surrounded by orbiting nutrient particles"
      cameraZ={6.5}
    >
      <FoodOrb palette={palette} animate={animate} detail={quality === "high" ? 2 : 1} />
      <Orbiters palette={palette} count={quality === "high" ? 140 : 60} animate={animate} />
    </SceneCanvas>
  );
}
