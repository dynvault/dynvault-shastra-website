"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { Daylight, DaylightEnvironment, SUN_POSITION } from "./Daylight";
import { TRUNK_CENTER } from "./install.config";
import { Prewarm } from "./Prewarm";
import { networkTreeFrame } from "./tree/networkTree.framing";
import { SandalwoodTree } from "./tree/SandalwoodTree";

/** One rendered frame of the scene, as an image, and the CSS size it was drawn at. */
export type TreeSnapshot = { url: string; width: number; height: number };

type NetworkTreeCanvasProps = {
  /** Receives the frame once the scene has drawn; the caller may then unmount the canvas. */
  onSnapshot: (snapshot: TreeSnapshot) => void;
  className?: string;
};

const FOV = 26;
const HALF_FOV_TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** Seen as the installation scene sees the whole tree: from the front, a little from the left and above. */
const VIEW = new THREE.Vector3(-0.12, 0.12, 1).normalize();
/** The key light's shadow covers the whole tree (as InstallCanvas's widest). */
const SHADOW = { left: -150, right: 150, top: 150, bottom: -150, far: 700 } as const;
const SHADOW_CENTER = new THREE.Vector3(TRUNK_CENTER.x, 70, TRUNK_CENTER.z);
const SHADOW_DISTANCE = 320;

function aim(camera: THREE.PerspectiveCamera, look: THREE.Vector3, distance: number) {
  camera.position.copy(look).addScaledVector(VIEW, distance);
  camera.near = distance * 0.4;
  camera.far = distance * 2;
  camera.lookAt(look);
  camera.updateProjectionMatrix();
}

/**
 * A fixed view of the whole tree (networkTreeFrame): the installation point
 * (the origin) lands where the diagram's link starts.
 */
function Framing({ sun }: { sun: RefObject<THREE.DirectionalLight | null> }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || size.height === 0) return;
    const aspect = size.width / size.height;
    const { span, cap } = networkTreeFrame(aspect);
    const distance = span / 2 / HALF_FOV_TAN;
    const right = new THREE.Vector3().crossVectors(VIEW, new THREE.Vector3(0, 1, 0)).negate().normalize();
    const up = new THREE.Vector3().crossVectors(right, VIEW).negate().normalize();
    // The point looked at, offset in the view plane so the origin projects to `cap`.
    const look = new THREE.Vector3()
      .addScaledVector(right, -(cap.x - 0.5) * span * aspect)
      .addScaledVector(up, (cap.y - 0.5) * span);
    aim(camera, look, distance);
    invalidate();
  }, [camera, size, invalidate]);

  // The sun keeps the installation scene's direction; its shadow covers this view.
  useLayoutEffect(() => {
    const light = sun.current;
    if (!light) return;
    light.target.position.copy(SHADOW_CENTER);
    light.target.updateMatrixWorld();
    light.position.copy(SHADOW_CENTER).addScaledVector(new THREE.Vector3(...SUN_POSITION).normalize(), SHADOW_DISTANCE);
    invalidate();
  }, [sun, invalidate]);

  return null;
}

/**
 * Draws the warmed scene once more and keeps that frame. Drawn and read in
 * the same task, so the drawing buffer still holds it (toBlob copies the
 * pixels at the call).
 */
function Capture({ ready, onSnapshot }: { ready: boolean; onSnapshot: (snapshot: TreeSnapshot) => void }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const done = useRef(false);

  useEffect(() => {
    if (!ready || done.current || size.width === 0) return;
    done.current = true;
    gl.render(scene, camera);
    gl.domElement.toBlob((blob) => {
      if (blob) onSnapshot({ url: URL.createObjectURL(blob), width: size.width, height: size.height });
    }, "image/png");
  }, [ready, gl, scene, camera, size, onSnapshot]);

  return null;
}

/**
 * The How it works diagram's tree: the Solution section's 3D tree (the same
 * model, materials and light), seen whole, from its soil to its crown. It
 * renders on demand, hands one frame to `onSnapshot` and is then unmounted
 * by NetworkTree, which releases its WebGL context.
 */
export default function NetworkTreeCanvas({ onSnapshot, className }: NetworkTreeCanvasProps) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const [ready, setReady] = useState(false);

  return (
    <div className={className}>
      <Canvas
        frameloop="demand"
        dpr={[1, 1.75]}
        shadows="variance"
        camera={{ fov: FOV, position: [0, 0, 400] }}
        gl={{ antialias: true, alpha: true }}
        aria-hidden="true"
      >
        <Daylight sun={sun} shadow={SHADOW} />
        <Framing sun={sun} />
        <Suspense fallback={null}>
          <Prewarm onReady={() => setReady(true)}>
            <SandalwoodTree />
          </Prewarm>
          <DaylightEnvironment />
          <Capture ready={ready} onSnapshot={onSnapshot} />
        </Suspense>
      </Canvas>
    </div>
  );
}
