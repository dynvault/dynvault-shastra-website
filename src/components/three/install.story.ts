/**
 * The installation scene's scroll state. Kept apart from install.config.ts
 * (which needs three.js) so the Solution section can create it without
 * pulling three.js into the page's initial JavaScript.
 */

/** Mutable value written by scroll (GSAP) and read every frame by the scene. */
export type InstallStory = {
  /** The installation: 0 (tracker approaching) → 1 (seated). */
  progress: number;
  /**
   * The opening view: 1 shows the whole tree, 0 the close-up on the trunk
   * where the installation happens. It reaches 0 before `progress` starts.
   */
  overview: number;
  /**
   * Right edge of the copy column as a fraction of the stage width (wide
   * layout), measured by the stage; the tracker starts just clear of it.
   */
  copyRight: number;
};
/**
 * How far the visitor scrolls through each part, in screens: the way in to
 * the trunk, then the installation.
 */
export const SCROLL_LENGTH = { opening: 0.8, installation: 1.7 } as const;

export const createInstallStory = (progress = 0, overview = 0): InstallStory => ({
  progress,
  overview,
  copyRight: 0.45,
});
