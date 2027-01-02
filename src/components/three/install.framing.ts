/**
 * Framing of the installation stage's opening: the whole standing tree,
 * then one continuous camera move in to its trunk, where the tracker is
 * installed. The same 3D tree throughout; only the camera moves.
 *
 * Units are the 3D scene's (see install.config.ts): world y = 0 is the
 * installation height, the ground is at TRUNK_BOTTOM.
 */

/** Trunk radius at the installation height (≈ 16 cm across). */
export const TRUNK_RADIUS = 5.5;
/** The ground, where the trunk's root flare meets the soil. */
export const TRUNK_BOTTOM = -70;
/** The installation point faces the viewer 30° round the trunk's left flank. */
export const ENTRY_ANGLE = Math.PI / 6;
/** The trunk's axis, one radius behind the installation point (install.config's TRUNK_CENTER.x). */
export const TRUNK_AXIS_X = TRUNK_RADIUS * Math.cos(ENTRY_ANGLE);

/**
 * The whole tree as the camera frames it (world units, from the trunk's
 * axis): the crown's reach to the left and to the right (an even crown,
 * its lobes a little longer on the right), its top, and the soil's near edge, which the
 * slightly raised view sees below the ground line. Measured from the model
 * (public/assets/models/sandalwood-tree.glb), leaves included.
 */
export const TREE_EXTENT = { left: 168, right: 170, top: 264, bottom: TRUNK_BOTTOM - 25 } as const;
const TREE = {
  minX: TRUNK_AXIS_X - TREE_EXTENT.left,
  maxX: TRUNK_AXIS_X + TREE_EXTENT.right,
  minY: TREE_EXTENT.bottom,
  maxY: TREE_EXTENT.top,
};

/**
 * The close-up the opening ends on: the first shot of the installation
 * (InstallCanvas's SHOTS[0]). `span` is the frame's world height, `y` the
 * height looked at, `frame` where the trunk sits across the frame.
 */
export const CLOSE_OPENING = { span: 34, y: 6, frame: 0.26 } as const;
/** Portrait canvases (below the copy) see a wider band, the trunk nearer the centre. */
export const PORTRAIT_SPAN = 1.15;
export const PORTRAIT_FRAME = 0.1;

/**
 * The stacked (narrow) layout, with the same rule as the stage's CSS:
 * portrait, or narrower than 960 px. There the canvas sits below the copy.
 */
export const isPortraitScreen = () => window.innerWidth / window.innerHeight <= 1 || window.innerWidth < 960;

/** A camera framing: the point looked at and the frame's world height. */
export type Frame = { x: number; y: number; span: number };

/** The close-up at the start of the installation. */
export function closeFrame(aspect: number, portrait: boolean): Frame {
  const span = portrait ? CLOSE_OPENING.span * PORTRAIT_SPAN : CLOSE_OPENING.span;
  const frame = portrait ? Math.min(CLOSE_OPENING.frame, PORTRAIT_FRAME) : CLOSE_OPENING.frame;
  return { x: TRUNK_AXIS_X - span * aspect * frame, y: CLOSE_OPENING.y, span };
}

/**
 * The whole tree: right of the copy and clear of the header (landscape:
 * 14 % free above, 4 % below), or filling the canvas below the copy
 * (portrait, clear of the canvas's faded top edge).
 */
export function wideFrame(aspect: number, portrait: boolean, copyRight: number): Frame {
  const width = TREE.maxX - TREE.minX;
  const height = TREE.maxY - TREE.minY;
  const centerX = (TREE.minX + TREE.maxX) / 2;
  const centerY = (TREE.minY + TREE.maxY) / 2;
  if (portrait) {
    const span = Math.max(height / 0.8, (width * 1.08) / aspect);
    return { x: centerX, y: centerY + 0.06 * span, span };
  }
  const left = copyRight + 0.04;
  const available = 1 - left - 0.03;
  const span = Math.max(height / 0.82, (width * 1.06) / (aspect * available));
  return { x: centerX - (left + available / 2 - 0.5) * span * aspect, y: centerY + 0.05 * span, span };
}

const smoothstep = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export type OpeningView = Frame & {
  /** 0 at the close-up → 1 over the whole tree, linear in the frame's height. */
  wideness: number;
};

/**
 * The view at an opening position (`overview`: 1 = whole tree, 0 = the
 * close-up). One continuous dolly: the frame shrinks exponentially (a steady
 * sense of approach) and the point looked at moves in step with it, so the
 * place on the trunk where the tracker goes holds still on screen.
 */
export function openingView(overview: number, aspect: number, portrait: boolean, copyRight: number): OpeningView {
  const close = closeFrame(aspect, portrait);
  if (overview <= 0) return { ...close, wideness: 0 };
  const wide = wideFrame(aspect, portrait, copyRight);
  const span = close.span * Math.pow(wide.span / close.span, smoothstep(clamp01(overview)));
  const wideness = (span - close.span) / (wide.span - close.span);
  return {
    x: close.x + (wide.x - close.x) * wideness,
    y: close.y + (wide.y - close.y) * wideness,
    span,
    wideness,
  };
}
