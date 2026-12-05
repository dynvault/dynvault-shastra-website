import { TREE_EXTENT, TRUNK_AXIS_X } from "../install.framing";

/** The How it works tree's box (width / height), as the diagram's CSS sets it. */
export const NETWORK_TREE_ASPECT = 516 / 862;

/** Room round the tree: at the sides, and below the soil / above the crown. */
const MARGIN_X = 0.03;
const MARGIN_Y = 0.03;

/**
 * The How it works view of the whole tree (no edge cut or faded): the frame's
 * world height, and where the installation point (the scene's origin, on
 * the trunk) lands in it as fractions from its top left, where the
 * diagram's first link starts. The tree is centred across the box and
 * stands on its bottom. Free of three.js: the diagram's page code uses it.
 */
export function networkTreeFrame(aspect: number) {
  const width = TREE_EXTENT.left + TREE_EXTENT.right;
  const height = TREE_EXTENT.top - TREE_EXTENT.bottom;
  const span = Math.max(height / (1 - 2 * MARGIN_Y), width / (1 - 2 * MARGIN_X) / aspect);
  const centerX = TRUNK_AXIS_X + (TREE_EXTENT.right - TREE_EXTENT.left) / 2;
  const centerY = TREE_EXTENT.bottom - MARGIN_Y * span + span / 2;
  return {
    span,
    cap: { x: 0.5 - centerX / (span * aspect), y: 0.5 + centerY / span },
  };
}
