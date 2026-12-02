/**
 * The installation scene: the real tracker screwed into a standing,
 * living sandalwood tree.
 *
 * Units are the optimised GLB's model units (scripts/optimize-model.mjs):
 * the cap is 2.46 units across for the deck's Ø 35 mm, so 1 unit ≈ 14.2 mm.
 * Tracker values below were measured from the GLB's assemblies.
 *
 * The scene is driven by one number, `progress` (0 → 1), written by the
 * section's scrubbed ScrollTrigger timeline. Everything the scene shows is a
 * pure function of it (`installPose`, the camera shots), so scrolling back up
 * replays the sequence exactly in reverse.
 */
import * as THREE from "three";

/** Model y of the cap's underside: the point that seats on the bark. */
export const CAP_SEAT_Y = 1.426;
/** Model y of the body's tip. */
export const TIP_Y = -2.23;
/** Outer radius of the threaded body (Ø 18 mm). */
export const BODY_RADIUS = 0.679;
/** Radius of the cap (Ø 35 mm). */
export const CAP_RADIUS = 1.23;
/**
 * Thread pitch. Measured from the GLB: crest points on the body line up on a
 * right-hand helix of 0.168 units per turn (alignment 0.91 vs 0.01 for left-hand).
 */
export const THREAD_PITCH = 0.168;
/** Insertion depth from first contact (tip on the bark) to the cap seated. */
export const SCREW_DEPTH = CAP_SEAT_Y - TIP_Y;

/**
 * The tree. A young sandalwood: ≈ 16 cm across at the installation height
 * (radius 5.5 units), so the 52 mm insertion stays well inside the wood.
 * World y = 0 is the installation height; the ground is far below frame.
 */
export const TRUNK_RADIUS = 5.5;
export const TRUNK_BOTTOM = -70;

/**
 * The installation point is the world origin, on the trunk's left flank,
 * turned 30° towards the camera so the cap faces the viewer once seated.
 * The tracker approaches horizontally along the bark normal from the left.
 */
const ENTRY_ANGLE = THREE.MathUtils.degToRad(30);
export const ENTRY_NORMAL = new THREE.Vector3(-Math.cos(ENTRY_ANGLE), 0, Math.sin(ENTRY_ANGLE));
/** The trunk's axis passes through this point (one radius behind the entry, along the normal). */
export const TRUNK_CENTER = ENTRY_NORMAL.clone().multiplyScalar(-TRUNK_RADIUS);

export const BARK_TEXTURES = {
  color: "/assets/textures/bark-diff.webp",
  normal: "/assets/textures/bark-nor.webp",
  arm: "/assets/textures/bark-arm.webp",
} as const;
/** World size of one bark texture tile (≈ 0.55 m: the finer bark of a younger stem). */
export const BARK_TEXTURE_SPAN = 38;

/** Mutable value written by scroll (GSAP) and read every frame by the scene. */
export type InstallStory = {
  progress: number;
  /**
   * Right edge of the copy column as a fraction of the stage width (wide
   * layout), measured by the stage; the tracker starts just clear of it.
   */
  copyRight: number;
};
export const createInstallStory = (progress = 0): InstallStory => ({ progress, copyRight: 0.45 });

/** Sequence boundaries along `progress`. */
export const PHASES = {
  /** Approach: the tracker comes in from the left and straightens. */
  approachEnd: 0.22,
  /** Alignment: hovering at the bark, then the tip meets it. */
  contactAt: 0.32,
  /** Screw-in: rotation and depth advance together until the cap seats. */
  seatedAt: 0.9,
} as const;

export type InstallPose = {
  /** Distance of the tracker's model origin from the entry point, along the bark normal. */
  out: number;
  /** Rotation about the tracker's own axis (radians). */
  spin: number;
  /** Tilt away from the installation axis while approaching (radians). */
  tilt: number;
  /** Height below the entry while approaching (world units): it starts low, under the copy. */
  drop: number;
  /** 0 → 1: the ring of opened bark around the entry point. */
  entry: number;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const range = (value: number, start: number, end: number) => clamp01((value - start) / (end - start));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Tracker origin distances from the bark for each stage of the sequence. */
const OUT_CONTACT = -TIP_Y; // tip touching the bark
const OUT_HOVER = OUT_CONTACT + 0.55;
/** Starts just right of the copy column, a little low, and travels in to the tree. */
export const OUT_START = OUT_CONTACT + 10;
const DROP_START = -1.4;
/**
 * Beyond this distance from the bark the tracker travels straight across
 * from the left (no depth change); within it, along the bark normal.
 */
export const OUT_NEAR = OUT_CONTACT + 3;
const OUT_SEATED = -CAP_SEAT_Y;

/** A screw turns once per pitch of travel; right-hand thread, clockwise seen from the cap. */
const spinForDepth = (depth: number) => -(depth / THREAD_PITCH) * Math.PI * 2;

/** The installation pose for a scroll progress between 0 and 1. */
export function installPose(progress: number): InstallPose {
  const p = clamp01(progress);
  const approach = smooth(range(p, 0, PHASES.approachEnd));
  const contact = smooth(range(p, PHASES.approachEnd, PHASES.contactAt));
  const screw = range(p, PHASES.contactAt, PHASES.seatedAt);
  const depth = SCREW_DEPTH * screw;

  let out: number;
  if (p < PHASES.approachEnd) out = lerp(OUT_START, OUT_HOVER, approach);
  else if (p < PHASES.contactAt) out = lerp(OUT_HOVER, OUT_CONTACT, contact);
  else out = OUT_CONTACT - depth;
  // Guard the exact end so float drift never lifts the cap off the bark.
  if (p >= PHASES.seatedAt) out = OUT_SEATED;

  return {
    out,
    // A quarter turn while it is brought into line, then exactly one turn per
    // pitch of depth, so the threads hold still against the bark.
    spin: lerp(0.9, 0, approach) + spinForDepth(depth),
    tilt: lerp(0.22, 0, approach),
    // Comes in nearly level, settling to the bore's height as it arrives.
    drop: lerp(DROP_START, 0, approach * approach),
    entry: smooth(range(p, PHASES.contactAt - 0.02, PHASES.contactAt + 0.1)),
  };
}
