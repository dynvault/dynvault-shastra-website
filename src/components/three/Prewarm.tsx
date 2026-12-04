"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";

type PrewarmProps = {
  children: ReactNode;
  /** Called on the first frame that draws the (warmed) children. */
  onReady?: () => void;
};

/** Lets the browser handle input and paint between steps. */
const nextTask = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

function texturesIn(root: THREE.Object3D) {
  const found = new Set<THREE.Texture>();
  root.traverse((object) => {
    const material = (object as THREE.Mesh).material;
    if (!material) return;
    for (const entry of Array.isArray(material) ? material : [material]) {
      for (const value of Object.values(entry)) if (value instanceof THREE.Texture) found.add(value);
    }
  });
  return found;
}

/**
 * Gets a scene's GPU work out of the way before its first visible frame.
 * Drawn for the first time, a scene uploads every texture and compiles every
 * shader inside that one frame, a single long main-thread task (hundreds of
 * milliseconds on a phone) that stalls scrolling. Here the children stay
 * hidden while each texture is uploaded in its own task and the shaders are
 * compiled in parallel by the driver (KHR_parallel_shader_compile, where
 * available); then they are shown, and look exactly as they would have.
 *
 * The children's materials must be final before this component's effect
 * runs (set them up during render or in a layout effect), and the scene's
 * lights and environment must be mounted, so the compiled programs are the
 * ones the first frame uses.
 */
export function Prewarm({ children, onReady }: PrewarmProps) {
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const group = useRef<THREE.Group>(null);
  const announced = useRef(false);
  const [warm, setWarm] = useState(false);

  useEffect(() => {
    const root = group.current;
    if (!root) return;
    let active = true;
    const warmUp = async () => {
      for (const texture of texturesIn(root)) {
        if (!active) return;
        gl.initTexture(texture);
        await nextTask();
      }
      if (active) await gl.compileAsync(root, camera, scene);
    };
    // A failure here only means the work happens in the first frame instead.
    warmUp()
      .catch(() => undefined)
      .then(() => {
        if (!active) return;
        setWarm(true);
        invalidate();
      });
    return () => {
      active = false;
    };
  }, [gl, camera, scene, invalidate]);

  useFrame(() => {
    if (!warm || announced.current) return;
    announced.current = true;
    onReady?.();
  });

  return (
    <group ref={group} visible={warm}>
      {children}
    </group>
  );
}
