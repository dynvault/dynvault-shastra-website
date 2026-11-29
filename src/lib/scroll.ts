import type Lenis from "lenis";

/**
 * The page's single Lenis instance (set by SmoothScroll), so components can
 * scroll programmatically through the same smoothing as the wheel.
 */
let lenis: Lenis | null = null;

export function registerLenis(instance: Lenis | null) {
  lenis = instance;
}

/** Scroll to an absolute page offset, smoothly unless motion is reduced. */
export function scrollToY(y: number) {
  if (lenis) {
    lenis.scrollTo(y);
    return;
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
}
