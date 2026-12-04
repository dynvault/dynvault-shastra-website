/**
 * The installation scene's scroll state. Kept apart from install.config.ts
 * (which needs three.js) so the Solution section can create it without
 * pulling three.js into the page's initial JavaScript.
 */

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
