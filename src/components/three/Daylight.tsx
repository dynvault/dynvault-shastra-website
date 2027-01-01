"use client";

import { Environment, Lightformer } from "@react-three/drei";
import type { RefObject } from "react";
import type * as THREE from "three";

/** The key light's position (from high left, in front): its direction never changes. */
export const SUN_POSITION = [-18, 30, 16] as const;

/** How dark the crown's shade is over the whole tree: softened, as light also reaches the trunk from all round. */
export const WIDE_SHADE = 0.62;

type DaylightProps = {
  sun?: RefObject<THREE.DirectionalLight | null>;
  /** The key light's shadow camera as first declared (scenes may move it). */
  shadow: { left: number; right: number; top: number; bottom: number; far: number };
  /** How dark its shadow is (1 = no sun at all). */
  shade?: number;
};

/**
 * Daylight on a living tree, shared by every scene that shows it, so it
 * looks the same everywhere: warm sun from high left, cool sky fill, a dark
 * ground bounce, and a rim from behind that separates the bark's silhouette
 * from the white page. The canopy casts soft, dappled shadow on the trunk.
 */
export function Daylight({ sun, shadow, shade = 1 }: DaylightProps) {
  return (
    <>
      <hemisphereLight args={["#eef4fa", "#3a352c", 0.65]} />
      <directionalLight
        ref={sun}
        position={SUN_POSITION}
        intensity={3.5}
        color="#fff1df"
        castShadow
        shadow-intensity={shade}
        // Soft by nature, so a small map is enough: blurring it is the
        // dearest part of a frame, and costs a quarter of a 2048 map's.
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-radius={4}
        shadow-blurSamples={12}
        shadow-camera-left={shadow.left}
        shadow-camera-right={shadow.right}
        shadow-camera-top={shadow.top}
        shadow-camera-bottom={shadow.bottom}
        shadow-camera-near={1}
        shadow-camera-far={shadow.far}
      />
      <directionalLight position={[16, 4, 10]} intensity={0.5} color="#dde8f2" />
      <directionalLight position={[10, 12, -20]} intensity={1.5} color="#ffffff" />
    </>
  );
}

/** Soft studio reflections (generated once, no files): mount inside Suspense. */
export function DaylightEnvironment() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.55}>
      <Lightformer form="rect" intensity={2} position={[0, 8, 4]} scale={[14, 5, 1]} />
      <Lightformer form="rect" intensity={1} position={[-8, 1, 3]} scale={[3, 10, 1]} />
      <Lightformer form="rect" intensity={1.2} position={[8, 2, 2]} scale={[3, 10, 1]} />
    </Environment>
  );
}
