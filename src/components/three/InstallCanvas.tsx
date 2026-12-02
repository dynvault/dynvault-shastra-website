"use client";

import { Environment, Lightformer, useGLTF, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { ENTRY_NORMAL, installPose, OUT_NEAR, OUT_START, PHASES, TRUNK_CENTER, type InstallStory } from "./install.config";
import { BARK_TEXTURE_URL, TRACKER_MODEL_URL, TRACKER_PARTS } from "./tracker.config";
import { prepareTrackerScene } from "./trackerMaterials";
import { SandalwoodTree } from "./tree/SandalwoodTree";

type InstallCanvasProps = {
  story: RefObject<InstallStory>;
  /** Filled with the canvas's invalidate(): call it whenever `story` changes. */
  invalidateRef: RefObject<(() => void) | null>;
  onReady?: () => void;
  className?: string;
};

const FOV = 26;
const HALF_FOV_TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const lerp = THREE.MathUtils.lerp;
const MODEL_AXIS = new THREE.Vector3(0, 1, 0);
/**
 * The stacked (narrow) layout is decided by the screen, with the same rule
 * as the stage's CSS: portrait, or narrower than 960 px. There the canvas
 * sits below the copy and can itself be nearly square.
 */
const isPortraitScreen = () => window.innerWidth / window.innerHeight <= 1 || window.innerWidth < 960;
/** On portrait screens the straight-across part of the approach is shortened to stay in frame. */
const PORTRAIT_TRAVEL = 0.6;

/** Turns the tracker's own axis (model +Y, the cap end) onto the bark normal. */
const ALIGN_TO_BARK = new THREE.Quaternion().setFromUnitVectors(MODEL_AXIS, ENTRY_NORMAL);
/** The horizontal direction around the trunk at the entry: the approach tilts about it. */
const TILT_AXIS = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), ENTRY_NORMAL).normalize();

const startLook = new THREE.Vector3();
/** World x of the cap end relative to the tracker's origin, at the start (cap faces left). */
const CAP_REACH = 1.8;

/**
 * How much of the straight-across approach to use. Wide layout: as much as
 * keeps the tracker's starting position (at progress 0) just right of the
 * measured copy column, so it never starts over the text at any width or
 * aspect ratio. Narrow layout: a fixed share that keeps it in frame.
 */
function travelScale(story: InstallStory | null, aspect: number) {
  if (isPortraitScreen()) return PORTRAIT_TRAVEL;
  const { look, visibleWidth } = frameAt(0, aspect, false, startLook);
  const clearX = look.x + ((story?.copyRight ?? 0.45) + 0.03 - 0.5) * visibleWidth + CAP_REACH;
  const nearX = ENTRY_NORMAL.x * OUT_NEAR;
  const available = Math.max(0, nearX - clearX);
  return Math.min(1, available / (OUT_START - OUT_NEAR));
}

/**
 * The real tracker (a clone of the cached GLB scene, so the hero's instance
 * is untouched) posed by `installPose`. The outer group places it on the
 * bark normal, cap outward, tip towards the trunk; the inner group spins it
 * about its own axis (model Y).
 */
function InstallingTracker({ story, entryRef }: { story: RefObject<InstallStory>; entryRef: RefObject<THREE.Mesh | null> }) {
  const { scene } = useGLTF(TRACKER_MODEL_URL, false, true);
  const bark = useTexture(BARK_TEXTURE_URL);
  const tracker = useMemo(() => {
    prepareTrackerScene(scene, bark);
    const clone = scene.clone(true);
    // The hero animates the cached scene's parts apart; the clone copies
    // whatever offsets they had. Here the tracker is always assembled.
    for (const part of TRACKER_PARTS) {
      const group = clone.getObjectByName(part);
      if (group) group.position.y = 0;
    }
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) object.castShadow = true;
    });
    return clone;
  }, [scene, bark]);

  const size = useThree((state) => state.size);
  const carrier = useRef<THREE.Group>(null);
  const spinner = useRef<THREE.Group>(null);
  const tilt = useMemo(() => new THREE.Quaternion(), []);

  useFrame(() => {
    if (!carrier.current || !spinner.current) return;
    const pose = installPose(story.current?.progress ?? 0);
    // The last stretch runs along the bark normal; further out the tracker
    // comes straight across from the left, at the same depth.
    const near = Math.min(pose.out, OUT_NEAR);
    carrier.current.position.copy(ENTRY_NORMAL).multiplyScalar(near);
    carrier.current.position.x -= Math.max(0, pose.out - OUT_NEAR) * travelScale(story.current, size.width / size.height);
    carrier.current.position.y += pose.drop;
    // Brought in nose-down a touch, levelling as it lines up with the bore.
    tilt.setFromAxisAngle(TILT_AXIS, pose.tilt);
    carrier.current.quaternion.copy(tilt).multiply(ALIGN_TO_BARK);
    spinner.current.rotation.y = pose.spin;

    const entry = entryRef.current;
    if (entry) {
      entry.visible = pose.entry > 0.001;
      (entry.material as THREE.MeshStandardMaterial).opacity = pose.entry;
      entry.scale.setScalar(lerp(0.7, 1, pose.entry));
    }
  });

  return (
    <group ref={carrier}>
      <group ref={spinner}>
        <primitive object={tracker} />
      </group>
    </group>
  );
}

/**
 * Camera, in beats that are pure functions of progress. `span` is the world
 * height of the frame; `x`/`y` the point looked at; `frame` where the trunk
 * sits across the screen (0 = centre, 0.5 = right edge) in landscape, so the
 * tree holds the right of the frame while the copy keeps the left.
 */
type Shot = { at: number; span: number; y: number; subjectX: number; frame: number };
const SHOTS: readonly Shot[] = [
  // Opening: the tree large on the right, trunk and limbs; the tracker
  // between the copy column and the trunk.
  { at: 0, span: 34, y: 6, subjectX: TRUNK_CENTER.x, frame: 0.26 },
  // Closer as it lines up with the bark.
  { at: PHASES.approachEnd, span: 24, y: 1.5, subjectX: TRUNK_CENTER.x, frame: 0.27 },
  // Close on the entry while it screws in. The entry sits about two-thirds
  // across, so the tracker works in the space between the copy and the tree.
  { at: PHASES.contactAt + 0.04, span: 14, y: 0.4, subjectX: 0, frame: 0.2 },
  { at: PHASES.seatedAt - 0.08, span: 12.5, y: 0.2, subjectX: 0, frame: 0.2 },
  // Settled: the cap on the bark, the trunk's full width and the limbs.
  { at: 1, span: 40, y: 9, subjectX: TRUNK_CENTER.x, frame: 0.26 },
];

const smoothstep = (t: number) => t * t * (3 - 2 * t);

function shotAt(progress: number): Omit<Shot, "at"> {
  let index = 0;
  while (index < SHOTS.length - 2 && progress > SHOTS[index + 1].at) index++;
  const from = SHOTS[index];
  const to = SHOTS[index + 1];
  const t = smoothstep(THREE.MathUtils.clamp((progress - from.at) / (to.at - from.at), 0, 1));
  return {
    span: lerp(from.span, to.span, t),
    y: lerp(from.y, to.y, t),
    subjectX: lerp(from.subjectX, to.subjectX, t),
    frame: lerp(from.frame, to.frame, t),
  };
}

/** Looking straight in from the front, a few degrees from above and to the left. */
const VIEW = new THREE.Vector3(-0.12, 0.06, 1).normalize();

type Framing = { look: THREE.Vector3; span: number; visibleWidth: number };

/** Where the camera looks and how much it sees, for a progress and canvas shape. */
function frameAt(progress: number, aspect: number, portrait: boolean, look: THREE.Vector3): Framing {
  const shot = shotAt(progress);
  // Portrait: the canvas sits below the copy (see InstallStage), so it is
  // used whole; a wider band keeps the trunk and tracker in proportion and
  // the trunk sits a little right of centre, the tracker entering from the left.
  const span = portrait ? shot.span * 1.15 : shot.span;
  const visibleWidth = span * aspect;
  const frame = portrait ? Math.min(shot.frame, 0.1) : shot.frame;
  look.set(shot.subjectX - visibleWidth * frame, shot.y, 0);
  return { look, span, visibleWidth };
}

function CameraRig({ story }: { story: RefObject<InstallStory> }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const { span } = frameAt(story.current?.progress ?? 0, size.width / size.height, isPortraitScreen(), look);
    const distance = span / 2 / HALF_FOV_TAN;
    camera.position.copy(look).addScaledVector(VIEW, distance);
    camera.lookAt(look);
  });

  return null;
}

/** Calls onReady once, after the first frame with every asset loaded has rendered. */
function ReadySignal({ onReady }: { onReady?: () => void }) {
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    onReady?.();
  });
  return null;
}

function Invalidator({ invalidateRef }: { invalidateRef: RefObject<(() => void) | null> }) {
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);
  return null;
}

/**
 * The installation scene. It renders on demand: only when the scroll
 * timeline changes `story` (via invalidateRef) or the canvas resizes, so a
 * paused scroll costs no GPU time.
 */
export default function InstallCanvas({ story, invalidateRef, onReady, className }: InstallCanvasProps) {
  const entryRef = useRef<THREE.Mesh>(null);

  return (
    <div className={className}>
      <Canvas
        frameloop="demand"
        dpr={[1, 1.75]}
        shadows="variance"
        camera={{ fov: FOV, near: 1, far: 400, position: [0, 4, 60] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        aria-hidden="true"
      >
        <Invalidator invalidateRef={invalidateRef} />
        <CameraRig story={story} />

        {/* Daylight on a living tree: warm sun from high left, cool sky fill,
            a dark ground bounce, and a rim from behind that separates the
            bark's silhouette from the white page. The canopy above casts
            soft, dappled shadow on the trunk. */}
        <hemisphereLight args={["#eef4fa", "#3a352c", 0.65]} />
        <directionalLight
          position={[-18, 30, 16]}
          intensity={3.5}
          color="#fff1df"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.04}
          shadow-radius={8}
          shadow-blurSamples={16}
          shadow-camera-left={-30}
          shadow-camera-right={30}
          shadow-camera-top={40}
          shadow-camera-bottom={-30}
          shadow-camera-near={1}
          shadow-camera-far={120}
        />
        <directionalLight position={[16, 4, 10]} intensity={0.5} color="#dde8f2" />
        <directionalLight position={[10, 12, -20]} intensity={1.5} color="#ffffff" />

        <Suspense fallback={null}>
          <SandalwoodTree entryRef={entryRef} />
          <InstallingTracker story={story} entryRef={entryRef} />
          <Environment resolution={256} frames={1} environmentIntensity={0.55}>
            <Lightformer form="rect" intensity={2} position={[0, 8, 4]} scale={[14, 5, 1]} />
            <Lightformer form="rect" intensity={1} position={[-8, 1, 3]} scale={[3, 10, 1]} />
            <Lightformer form="rect" intensity={1.2} position={[8, 2, 2]} scale={[3, 10, 1]} />
          </Environment>
          <ReadySignal onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}
