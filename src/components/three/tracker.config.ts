/**
 * Configuration for the optimised tracker model
 * (built by scripts/optimize-model.mjs from ../shastra/tracker.glb).
 */

export const TRACKER_MODEL_URL = `/assets/models/tracker.glb?v=${process.env.MODELS_VERSION}`;
export const BARK_TEXTURE_URL = `/assets/models/bark-cap.webp?v=${process.env.MODELS_VERSION}`;

/** Assemblies in the GLB, from the tip of the body to the cap. */
export type TrackerPart = "body" | "battery" | "electronics" | "seal" | "mount" | "antenna" | "cap";

export const TRACKER_PARTS: readonly TrackerPart[] = [
  "body",
  "battery",
  "electronics",
  "seal",
  "mount",
  "antenna",
  "cap",
];

/**
 * Distance each assembly travels along the tracker axis when fully exploded,
 * in model units (the assembled tracker is 4.46 units long). Spacing follows
 * the order of the official exploded render (T6).
 */
export const EXPLODE_OFFSET: Record<TrackerPart, number> = {
  body: 0,
  battery: 3.3,
  electronics: 4.6,
  seal: 5.45,
  mount: 5.95,
  antenna: 6.85,
  cap: 7.45,
};

/**
 * Parts whose callout anchors at the centre rather than the silhouette edge.
 * The antenna is a thin disc seen edge-on plus a wire, so its bounding
 * circle's edge falls in empty space; its centre lies on the visible wire.
 */
export const CALLOUT_AT_CENTER: ReadonlySet<TrackerPart> = new Set(["antenna"]);

/** Model-space extent along the axis, assembled. */
export const MODEL_HALF_LENGTH = 2.23;

/** Mutable values written by scroll (GSAP) and read every frame by the scene. */
export type TrackerStory = {
  /** 0 = upright hero pose, 1 = lying on its side for the exploded view. */
  turn: number;
  /** 0 = assembled, 1 = fully exploded. */
  explode: number;
};

export const createStory = (): TrackerStory => ({ turn: 0, explode: 0 });

/** The exploded view accepts input from this point of the story on. */
export const INTERACTIVE_FROM = 0.85;

/** How far the exploded view tilts toward or away from the viewer (radians). */
export const PITCH_LIMIT = 1.1;

/**
 * Mutable pointer state for inspecting the exploded tracker, written by DOM
 * pointer handlers (useTrackerInteraction) and read every frame by the scene.
 */
export type TrackerInteraction = {
  /** Set by the scene each frame: the exploded view is on screen. */
  active: boolean;
  /** A hovering pointer (mouse or pen) is over the canvas. */
  hovering: boolean;
  /** Pointer position in normalised device coordinates. */
  ndc: { x: number; y: number };
  dragging: boolean;
  /** Orbit targets in radians: yaw around the screen's vertical, pitch around its horizontal. */
  yaw: number;
  pitch: number;
  /** Release velocity (radians per second), decaying after a drag. */
  velocity: { yaw: number; pitch: number };
  /** performance.now() of the last drag or tap. */
  lastInput: number;
  /** A tap (touch) waiting to be resolved against the parts, in NDC. */
  tap: { x: number; y: number } | null;
  /** The part chosen by tap; touch has no hover. */
  selected: TrackerPart | null;
};

export const createInteraction = (): TrackerInteraction => ({
  active: false,
  hovering: false,
  ndc: { x: 0, y: 0 },
  dragging: false,
  yaw: 0,
  pitch: 0,
  velocity: { yaw: 0, pitch: 0 },
  lastInput: 0,
  tap: null,
  selected: null,
});
