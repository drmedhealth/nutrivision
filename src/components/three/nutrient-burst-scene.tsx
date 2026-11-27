"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
  Object3D,
} from "three";
import {
  MACROS,
  TIMELINE,
  computeBurstLayout,
  easeInOutCubic,
  easeOutCubic,
  type BurstInput,
} from "./burst-layout";
import { SceneCanvas } from "./scene-canvas";
import {
  useEffectiveQuality,
  useScenePalette,
  useSceneMotion,
  type ScenePalette,
} from "./scene-config";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function macroColors(p: ScenePalette) {
  return [p.protein, p.carbs, p.fat, p.fiber];
}

function Burst({
  input,
  budget,
  palette,
  reduced,
}: {
  input: BurstInput;
  budget: number;
  palette: ScenePalette;
  reduced: boolean;
}) {
  const layout = useMemo(() => computeBurstLayout(input, budget), [input, budget]);
  const particles = useRef<InstancedMesh>(null);
  const orb = useRef<Mesh>(null);
  const group = useRef<Group>(null);
  const arcs = useRef<(Mesh | null)[]>([]);
  const dummy = useRef<Object3D | null>(null);
  const start = useRef<number | null>(null);

  useLayoutEffect(() => {
    const m = particles.current;
    if (!m) return;
    const colors = macroColors(palette);
    const c = new Color();
    for (let i = 0; i < layout.count; i++)
      m.setColorAt(i, c.set(colors[layout.macro[i] ?? 0] ?? palette.protein));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [layout, palette]);

  useFrame(({ clock }) => {
    const m = particles.current;
    if (!m) return;
    start.current ??= clock.getElapsedTime();
    const t = reduced ? TIMELINE.settle + 1 : clock.getElapsedTime() - start.current;
    const d = (dummy.current ??= new Object3D());

    // Phase 1: plate/orb pulses, then collapses as it "explodes".
    if (orb.current) {
      const pulse = t < TIMELINE.pulse ? 1 + Math.sin((t / TIMELINE.pulse) * Math.PI) * 0.18 : 0;
      const collapse = t < TIMELINE.pulse ? 1 : Math.max(0, 1 - (t - TIMELINE.pulse) * 6);
      orb.current.scale.setScalar(Math.max(0.0001, (t < TIMELINE.pulse ? pulse : collapse) * 0.8));
      orb.current.visible = collapse > 0.001;
    }

    const explodeT = easeOutCubic(
      clamp01((t - TIMELINE.pulse) / (TIMELINE.explode - TIMELINE.pulse)),
    );
    const settleT = easeInOutCubic(
      clamp01((t - TIMELINE.explode) / (TIMELINE.settle - TIMELINE.explode)),
    );
    const float = reduced ? 0 : 1 - settleT;

    for (let i = 0; i < layout.count; i++) {
      const bx = (layout.burst[i * 3] ?? 0) * explodeT;
      const by = (layout.burst[i * 3 + 1] ?? 0) * explodeT;
      const bz = (layout.burst[i * 3 + 2] ?? 0) * explodeT;
      const wobble = Math.sin(t * 2 + i) * 0.08 * float;
      d.position.set(
        bx + ((layout.target[i * 3] ?? 0) - bx) * settleT + wobble,
        by + ((layout.target[i * 3 + 1] ?? 0) - by) * settleT + wobble,
        bz + ((layout.target[i * 3 + 2] ?? 0) - bz) * settleT,
      );
      const appear = t < TIMELINE.pulse ? 0 : 1;
      d.scale.setScalar((layout.scale[i] ?? 0.05) * appear);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;

    // Rings fade in as particles settle.
    arcs.current.forEach((arc) => {
      if (!arc) return;
      (arc.material as MeshBasicMaterial).opacity = settleT * (palette.dark ? 0.55 : 0.7);
    });

    if (group.current && !reduced) {
      group.current.rotation.x = -0.35 + Math.sin(t * 0.4) * 0.05;
      group.current.rotation.y = Math.sin(t * 0.25) * 0.25;
    }
  });

  const colors = macroColors(palette);

  return (
    <group ref={group} rotation={[-0.35, 0, 0]}>
      <mesh ref={orb}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial
          color={palette.orb}
          flatShading
          emissive={palette.orb}
          emissiveIntensity={palette.emissive}
        />
      </mesh>
      <instancedMesh
        key={layout.count}
        ref={particles}
        args={[undefined, undefined, Math.max(1, layout.count)]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial roughness={0.3} metalness={0.05} />
      </instancedMesh>
      {layout.rings.map((ring, i) => (
        <group key={ring.macro}>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[ring.radius, 0.012, 6, 96]} />
            <meshBasicMaterial
              color={palette.ring}
              transparent
              opacity={palette.dark ? 0.12 : 0.18}
            />
          </mesh>
          {ring.grams > 0 ? (
            <mesh
              ref={(el) => {
                arcs.current[i] = el;
              }}
              rotation={[0, 0, Math.PI / 2 - ring.arc]}
            >
              <torusGeometry args={[ring.radius, 0.05, 10, 96, ring.arc]} />
              <meshBasicMaterial color={colors[i] ?? palette.protein} transparent opacity={0} />
            </mesh>
          ) : null}
        </group>
      ))}
    </group>
  );
}

export interface NutrientBurstProps {
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

/** "Plate explodes into nutrient spheres, then settles into macro rings." */
export default function NutrientBurstScene({ protein, carbs, fat, fiber }: NutrientBurstProps) {
  const palette = useScenePalette();
  const quality = useEffectiveQuality();
  const { reduced } = useSceneMotion();
  const input = useMemo(() => ({ protein, carbs, fat, fiber }), [protein, carbs, fat, fiber]);
  const label = `3D macro rings: ${MACROS.map((m) => `${m} ${Math.round(input[m])} g`).join(", ")}`;
  return (
    <SceneCanvas label={label} cameraZ={7}>
      <Burst
        input={input}
        budget={quality === "high" ? 420 : 160}
        palette={palette}
        reduced={reduced}
      />
    </SceneCanvas>
  );
}
