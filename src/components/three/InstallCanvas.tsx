"use client";

import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { ENTRY_NORMAL, installPose, OUT_NEAR, OUT_START, PHASES, TRUNK_CENTER, type InstallStory } from "./install.config";
import { BARK_TEXTURE_URL, TRACKER_MODEL_URL, TRACKER_PARTS, type TrackerPart } from "./tracker.config";
import { prepareTrackerScene } from "./trackerMaterials";
import { CLOSE_OPENING, isPortraitScreen, openingView, PORTRAIT_FRAME, PORTRAIT_SPAN } from "./install.framing";
import { Daylight, DaylightEnvironment, SUN_POSITION, WIDE_SHADE } from "./Daylight";
import { Prewarm } from "./Prewarm";
import { crownPoints } from "./tree/crownPoints";
import { breeze } from "./tree/foliage";
import { SandalwoodTree } from "./tree/SandalwoodTree";
import { useBitmapTextures } from "./useBitmapTextures";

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
/** The assembled tracker hides these parts completely (the hero shows them apart). */
const ENCLOSED_PARTS: ReadonlySet<TrackerPart> = new Set(["battery", "electronics", "antenna"]);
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

/** Scales each material's own opacity (kept in userData) by `fade`. */
function fadeMaterials(materials: readonly THREE.Material[], fade: number) {
  for (const material of materials) material.opacity = (material.userData.opacity as number) * fade;
}

function setClipping(camera: THREE.Camera, near: number, far: number) {
  if (!(camera instanceof THREE.PerspectiveCamera) || (camera.near === near && camera.far === far)) return;
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
}

/**
 * The real tracker (a clone of the cached GLB scene, so the hero's instance
 * is untouched) posed by `installPose`. The outer group places it on the
 * bark normal, cap outward, tip towards the trunk; the inner group spins it
 * about its own axis (model Y).
 */
function InstallingTracker({ story, entryRef }: { story: RefObject<InstallStory>; entryRef: RefObject<THREE.Mesh | null> }) {
  useBitmapTextures.preload([BARK_TEXTURE_URL]);
  const { scene } = useGLTF(TRACKER_MODEL_URL, false, true);
  const [bark] = useBitmapTextures([BARK_TEXTURE_URL]);
  const tracker = useMemo(() => {
    prepareTrackerScene(scene, bark);
    const clone = scene.clone(true);
    // The hero animates the cached scene's parts apart; the clone copies
    // whatever offsets they had. Here the tracker is always assembled.
    for (const part of TRACKER_PARTS) {
      const group = clone.getObjectByName(part);
      if (!group) continue;
      group.position.y = 0;
      // Enclosed by the body and the cap: never seen here, so never drawn.
      if (ENCLOSED_PARTS.has(part)) group.visible = false;
    }
    // Its own copies of the materials (the hero's tracker shares the
    // originals), transparent so it can fade in at the end of the opening.
    // At full opacity it draws exactly as an opaque material would.
    const materials: THREE.Material[] = [];
    const own = (material: THREE.Material) => {
      const copy = material.clone();
      copy.transparent = true;
      copy.userData.opacity = copy.opacity;
      materials.push(copy);
      return copy;
    };
    clone.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.castShadow = true;
      object.material = Array.isArray(object.material) ? object.material.map(own) : own(object.material);
    });
    return { object: clone, materials };
  }, [scene, bark]);
  useLayoutEffect(
    () => () => {
      for (const material of tracker.materials) material.dispose();
    },
    [tracker],
  );
  const shown = useRef(-1);
  /** Frames still to draw it in, unseen, so its first appearance does not wait for the graphics chip to load it. */
  const warming = useRef(2);

  const size = useThree((state) => state.size);
  const carrier = useRef<THREE.Group>(null);
  const spinner = useRef<THREE.Group>(null);
  const tilt = useMemo(() => new THREE.Quaternion(), []);

  useFrame(() => {
    if (!carrier.current || !spinner.current) return;
    // A speck over the whole tree, so out of sight there; it fades in on the
    // way to the trunk, while the tree is still coming closer, so the view
    // never rests on bare bark.
    const fade = 1 - smoothstep(THREE.MathUtils.clamp(((story.current?.overview ?? 0) - 0.5) / 0.25, 0, 1));
    carrier.current.visible = fade > 0.001 || warming.current > 0;
    if (warming.current > 0) warming.current--;
    if (fade !== shown.current) {
      shown.current = fade;
      fadeMaterials(tracker.materials, fade);
    }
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
        <primitive object={tracker.object} />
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
  { at: 0, span: CLOSE_OPENING.span, y: CLOSE_OPENING.y, subjectX: TRUNK_CENTER.x, frame: CLOSE_OPENING.frame },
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

/**
 * Looking straight in from the front, a few degrees from above and to the
 * left; over the whole tree, from a little higher, so the soil it stands in
 * reads as ground. The camera rises smoothly as it pulls back.
 */
const VIEW = { x: -0.12, close: 0.06, wide: 0.17 } as const;

type Framing = { look: THREE.Vector3; span: number; visibleWidth: number };

/** Where the camera looks and how much it sees, for a progress and canvas shape. */
function frameAt(progress: number, aspect: number, portrait: boolean, look: THREE.Vector3): Framing {
  const shot = shotAt(progress);
  // Portrait: the canvas sits below the copy (see InstallStage), so it is
  // used whole; a wider band keeps the trunk and tracker in proportion and
  // the trunk sits a little right of centre, the tracker entering from the left.
  const span = portrait ? shot.span * PORTRAIT_SPAN : shot.span;
  const visibleWidth = span * aspect;
  const frame = portrait ? Math.min(shot.frame, PORTRAIT_FRAME) : shot.frame;
  look.set(shot.subjectX - visibleWidth * frame, shot.y, 0);
  return { look, span, visibleWidth };
}

/**
 * The key light's shadow camera in the close-up (as declared below) and
 * over the whole tree, from the soil to the top of the crown.
 */
const SUN_DIRECTION = new THREE.Vector3(...SUN_POSITION);
const SUN_DISTANCE = SUN_DIRECTION.length();
SUN_DIRECTION.normalize();
const CLOSE_SHADOW = { half: 30, top: 40, bottom: -30, far: 120 } as const;
const CLOSE_SHADOW_CAMERA = { left: -CLOSE_SHADOW.half, right: CLOSE_SHADOW.half, top: CLOSE_SHADOW.top, bottom: CLOSE_SHADOW.bottom, far: CLOSE_SHADOW.far };
/** From this much of the wide view on, the shadow covers the whole tree and needs no redrawing as the camera moves. */
const SHADOW_SETTLED = 0.3;
const WIDE_SHADOW = { half: 150, distance: 320, far: 660 } as const;
const WIDE_SHADOW_CENTER = new THREE.Vector3(TRUNK_CENTER.x, 75, TRUNK_CENTER.z);

/**
 * Moves the key light's shadow camera with the view: in the wider views it
 * covers what is on screen (so the limbs shade the trunk), and as the view
 * closes in it narrows back to exactly the close-up's frustum. The light's
 * direction never changes, so neither does the lighting.
 */
function fitShadow(light: THREE.DirectionalLight, k: number) {
  light.shadow.intensity = lerp(1, WIDE_SHADE, k);
  const camera = light.shadow.camera;
  const lerpTo = (close: number, wide: number) => (k === 0 ? close : lerp(close, wide, k));
  camera.left = lerpTo(-CLOSE_SHADOW.half, -WIDE_SHADOW.half);
  camera.right = lerpTo(CLOSE_SHADOW.half, WIDE_SHADOW.half);
  camera.top = lerpTo(CLOSE_SHADOW.top, WIDE_SHADOW.half);
  camera.bottom = lerpTo(CLOSE_SHADOW.bottom, -WIDE_SHADOW.half);
  camera.far = lerpTo(CLOSE_SHADOW.far, WIDE_SHADOW.far);
  camera.updateProjectionMatrix();
  light.target.position.set(0, 0, 0).lerp(WIDE_SHADOW_CENTER, k);
  light.target.updateMatrixWorld();
  if (k === 0) light.position.set(...SUN_POSITION);
  else light.position.copy(light.target.position).addScaledVector(SUN_DIRECTION, lerp(SUN_DISTANCE, WIDE_SHADOW.distance, k));
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const panEye = new THREE.Vector3();
const panForward = new THREE.Vector3();
const panRight = new THREE.Vector3();
const panUp = new THREE.Vector3();
const panOffset = new THREE.Vector3();
/** The trunk never pans further right than this across the frame. */
const TRUNK_LIMIT = 0.82;
/** Over this stretch of the opening (overview) the pan eases back to none. */
const PAN_RELEASE = { start: 0.4, end: 0.1 } as const;
const ramp = (value: number, from: number, to: number) => smoothstep(THREE.MathUtils.clamp((value - from) / (to - from), 0, 1));

/**
 * The opening frames the whole, even crown right of the copy (wideFrame);
 * on the way in, its spreading left side would pass behind the copy.
 * Returns how far to pan the camera left (world x) so that the leaf sprays
 * in frame clear the copy column: 0 when the crown is clear anyway (over
 * the whole tree, and near the close-up). Each spray counts fully well
 * inside the frame and fades out towards its top and bottom edges and off
 * its left edge, so the pan changes smoothly with the scroll (no jumps as
 * sprays leave the frame). Bounded so the trunk stays in frame.
 */
function panClearOfCopy(look: THREE.Vector3, view: THREE.Vector3, distance: number, aspect: number, copyRight: number) {
  const points = crownPoints.positions;
  if (points.length === 0) return 0;
  panEye.copy(look).addScaledVector(view, distance);
  panForward.copy(view).negate();
  panRight.crossVectors(panForward, WORLD_UP).normalize();
  panUp.crossVectors(panRight, panForward);
  const slope = (screenX: number) => (screenX - 0.5) * 2 * HALF_FOV_TAN * aspect;
  // The pan that brings a point (`across`, `depth`) to the screen slope
  // `target`: panning moves it across by right.x and in depth by forward.x.
  const panTo = (across: number, depth: number, target: number) => (target * depth - across) / (panRight.x - target * panForward.x);
  const copyEdge = slope(copyRight + 0.02);
  let pan = 0;
  for (let i = 0; i < points.length; i += 3) {
    panOffset.set(points[i], points[i + 1], points[i + 2]).sub(panEye);
    const depth = panOffset.dot(panForward);
    if (depth <= 1) continue;
    const up = Math.abs(panOffset.dot(panUp) / (depth * HALF_FOV_TAN));
    if (up >= 1) continue;
    const across = panOffset.dot(panRight);
    const needed = panTo(across, depth, copyEdge);
    if (needed <= pan) continue;
    // Where it is across the frame now (0 = left edge, 1 = right edge).
    const screen = across / depth / (2 * HALF_FOV_TAN * aspect) + 0.5;
    const weight = (1 - ramp(up, 0.7, 1)) * ramp(screen, -0.2, 0.05);
    pan = Math.max(pan, needed * weight);
  }
  // The trunk (its axis at the installation height) stays left of TRUNK_LIMIT.
  panOffset.set(TRUNK_CENTER.x, 0, TRUNK_CENTER.z).sub(panEye);
  const trunkMax = panTo(panOffset.dot(panRight), panOffset.dot(panForward), slope(TRUNK_LIMIT));
  return Math.min(pan, Math.max(0, trunkMax));
}

/** The close-up's clipping planes; wider views need them further out. */
const CLOSE_NEAR = 1;
const CLOSE_FAR = 400;

function CameraRig({ story, sun }: { story: RefObject<InstallStory>; sun: RefObject<THREE.DirectionalLight | null> }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const look = useMemo(() => new THREE.Vector3(), []);
  const view = useMemo(() => new THREE.Vector3(), []);
  const fitted = useRef({ fit: -1, progress: -1 });

  useFrame(({ gl }) => {
    const aspect = size.width / size.height;
    const portrait = isPortraitScreen();
    let { span } = frameAt(story.current?.progress ?? 0, aspect, portrait, look);

    // The opening: one continuous dolly from the whole tree in to the
    // close-up the installation starts from (install.framing).
    const overview = story.current?.overview ?? 0;
    let k = 0;
    if (overview > 0) {
      const opening = openingView(overview, aspect, portrait, story.current?.copyRight ?? 0.45);
      look.set(opening.x, opening.y, 0);
      span = opening.span;
      k = opening.wideness;
    }

    const distance = span / 2 / HALF_FOV_TAN;
    view.set(VIEW.x, k === 0 ? VIEW.close : lerp(VIEW.close, VIEW.wide, k), 1).normalize();
    // Side by side with the copy, the crown's left side stays clear of it;
    // the pan eases out over the last stretch in to the close-up.
    if (k > 0 && !portrait) {
      const pan = panClearOfCopy(look, view, distance, aspect, story.current?.copyRight ?? 0.45);
      look.setX(look.x - pan * ramp(overview, PAN_RELEASE.end, PAN_RELEASE.start));
    }
    camera.position.copy(look).addScaledVector(view, distance);
    camera.lookAt(look);
    setClipping(camera, k === 0 ? CLOSE_NEAR : Math.max(CLOSE_NEAR, distance * 0.08), Math.max(CLOSE_FAR, distance * 2 + 200));
    // The shadow map is redrawn only when something in it has moved: its
    // camera, or the tracker. A breeze or a resize reuses it.
    const fit = Math.min(1, k / SHADOW_SETTLED);
    const progress = story.current?.progress ?? 0;
    if (sun.current && fit !== fitted.current.fit) fitShadow(sun.current, fit);
    if (fit !== fitted.current.fit || progress !== fitted.current.progress) gl.shadowMap.needsUpdate = true;
    fitted.current.fit = fit;
    fitted.current.progress = progress;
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

/** Between scrolls the breeze redraws the scene this often: smooth for so slow a movement, at half the cost of every frame. */
const BREEZE_FRAME_MS = 1000 / 30;

/** After this long without scrolling the breeze dies down, over the time below, and the scene rests. */
const BREEZE_LASTS_MS = 9000;
const BREEZE_FADES_MS = 4000;

/**
 * A light breeze in the crown: only while leaves are in view, the stage is
 * on screen and motion is welcome. It dies down when the page is left
 * alone, so an idle page costs no GPU time.
 */
function Breeze({ story }: { story: RefObject<InstallStory> }) {
  const invalidate = useThree((state) => state.invalidate);
  const canvas = useThree((state) => state.gl.domElement);
  const wokenAt = useRef(0);
  const speed = useRef(0);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = false;
    const wake = () => {
      wokenAt.current = performance.now();
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });
    observer.observe(canvas);
    window.addEventListener("scroll", wake, { passive: true });
    const timer = window.setInterval(() => {
      const resting = performance.now() - wokenAt.current > BREEZE_LASTS_MS + BREEZE_FADES_MS;
      if (!resting && onScreen && !document.hidden && !still.matches && crownInView(story.current)) invalidate();
    }, BREEZE_FRAME_MS);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", wake);
      window.clearInterval(timer);
    };
  }, [canvas, invalidate, story]);

  useFrame((_, delta) => {
    // The clock slows to a stop and picks up again, so the leaves never jump.
    const idle = performance.now() - wokenAt.current - BREEZE_LASTS_MS;
    const target = 1 - THREE.MathUtils.clamp(idle / BREEZE_FADES_MS, 0, 1);
    const step = Math.min(delta, 0.05);
    speed.current = THREE.MathUtils.damp(speed.current, target, 2.5, step);
    breeze.value += step * speed.current;
  });
  return null;
}

/** The canvas's pixel ratio: as designed, and for a graphics chip that cannot keep up. */
const PIXEL_RATIO = 1.35;
const PIXEL_RATIO_WEAK = 1;
/** A scrolled frame slower than this is a slow one (60 a second take 17 ms). */
const SLOW_FRAME_MS = 30;
/** So many scrolled frames in a row are judged together; a longer gap is a pause, and the count starts again. */
const JUDGED_FRAMES = 40;
const PAUSE_MS = 250;

/**
 * Keeps the scene in step with the scroll.
 *
 * While the story moves, every frame asks for the next one. Without that the
 * on-demand loop stops after each frame, and the scroll's next redraw comes
 * too late to catch the following one: the scene would move at half the
 * page's frame rate.
 *
 * And it keeps scrolling smooth on weak graphics chips: when nearly all
 * frames of a stretch of scrolling are slow, the scene is drawn a little less
 * sharply from then on. It never goes back up, so the picture does not waver.
 */
function KeepPace({ story }: { story: RefObject<InstallStory> }) {
  const last = useRef({ at: 0, place: -1, slow: 0, frames: 0, lowered: false });

  useFrame(({ setDpr, invalidate }) => {
    const state = last.current;
    const now = performance.now();
    const gap = now - state.at;
    const place = (story.current?.progress ?? 0) - (story.current?.overview ?? 0);
    const moved = place !== state.place;
    state.at = now;
    state.place = place;
    if (moved) invalidate();
    // The breeze draws more slowly on purpose: only frames that follow the scroll count.
    if (!moved || state.lowered) return;
    if (gap > PAUSE_MS) {
      state.frames = 0;
      state.slow = 0;
      return;
    }
    state.frames++;
    if (gap > SLOW_FRAME_MS) state.slow++;
    if (state.frames < JUDGED_FRAMES) return;
    if (state.slow > JUDGED_FRAMES * 0.8) {
      state.lowered = true;
      // Before this frame is drawn, so the resized canvas is never seen empty.
      setDpr(PIXEL_RATIO_WEAK);
    }
    state.frames = 0;
    state.slow = 0;
  });
  return null;
}

/** The close-up (overview 0) is clear of leaves; any wider view may show some. */
const crownInView = (story: InstallStory | null) => (story?.overview ?? 0) > 0;

/**
 * The installation scene. It renders on demand: when the scroll timeline
 * changes `story` (via invalidateRef), the canvas resizes, or the breeze
 * moves leaves that are in view; a paused close-up costs no GPU time.
 */
export default function InstallCanvas({ story, invalidateRef, onReady, className }: InstallCanvasProps) {
  const entryRef = useRef<THREE.Mesh>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const renderer = useRef<THREE.WebGLRenderer | null>(null);

  return (
    <div className={className}>
      <Canvas
        frameloop="demand"
        // The same on any screen: leaves are finer than a pixel of an
        // ordinary display, and drawn at its own ratio they look soft and
        // grainy. More is not worth its cost: this is antialiased as well.
        dpr={PIXEL_RATIO}
        shadows="variance"
        camera={{ fov: FOV, near: CLOSE_NEAR, far: CLOSE_FAR, position: [0, 4, 60] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          renderer.current = gl;
          // Redrawn on request (CameraRig).
          gl.shadowMap.autoUpdate = false;
          gl.shadowMap.needsUpdate = true;
        }}
        aria-hidden="true"
      >
        <Invalidator invalidateRef={invalidateRef} />
        <CameraRig story={story} sun={sun} />

        <Daylight sun={sun} shadow={CLOSE_SHADOW_CAMERA} />

        <Suspense fallback={null}>
          <Prewarm
            onReady={() => {
              // The tree's first frame: its shadow with it.
              if (renderer.current) renderer.current.shadowMap.needsUpdate = true;
              onReady?.();
            }}
          >
            <Breeze story={story} />
            <KeepPace story={story} />
            <SandalwoodTree entryRef={entryRef} crownInView={() => crownInView(story.current)} />
            <InstallingTracker story={story} entryRef={entryRef} />
          </Prewarm>
          <DaylightEnvironment />
        </Suspense>
      </Canvas>
    </div>
  );
}
