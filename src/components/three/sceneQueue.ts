import { loadingInBackground } from "@/lib/prerender";

/**
 * Orders the page's 3D work so the hero comes first.
 *
 * The Solution section's installation scene is prepared ahead of time, while
 * the page is idle, so it is ready before a visitor scrolls to it. Building it
 * (fetching ~1.2 MB of bark textures, generating the tree, uploading
 * textures to the GPU) used to start during the hero's own loading and
 * delayed the hero's first 3D frame. Idle-time preparation now waits until
 * the hero has settled: its model is on screen, or its static render is
 * shown instead. Scrolling near the scene still starts it at once.
 */
let heroSettled = false;
const waiting = new Set<() => void>();

/** Called by the hero once it shows its model or its fallback render. */
export function markHeroSettled() {
  if (heroSettled) return;
  heroSettled = true;
  for (const callback of waiting) callback();
  waiting.clear();
}

/** Runs `callback` once the hero has settled (at once if it already has). Returns a cancel function. */
export function whenHeroSettled(callback: () => void): () => void {
  if (heroSettled) {
    callback();
    return () => {};
  }
  waiting.add(callback);
  return () => {
    waiting.delete(callback);
  };
}

const started = new Set<string>();

/**
 * Starts downloading a scene's model as soon as the hero has settled, ahead
 * of building the scene (which waits for the page to be idle, see
 * InstallStage), so the download overlaps that wait instead of following
 * it. Not before: the first screen keeps the bandwidth to itself. It is a
 * fetch preload, the same kind as the hero's, so three's loader reuses the
 * response (even one still in flight) instead of fetching it again. Nothing
 * is parsed or uploaded to the GPU here.
 */
export function prefetchModel(url: string): () => void {
  const start = () => {
    if (started.has(url)) return;
    started.add(url);
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "fetch";
    link.crossOrigin = "anonymous";
    link.type = "model/gltf-binary";
    link.href = url;
    document.head.append(link);
  };
  // Opened in the background there is no first screen to protect yet: fetch everything now.
  if (loadingInBackground()) {
    start();
    return () => {};
  }
  return whenHeroSettled(start);
}
