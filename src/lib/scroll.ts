import type Lenis from "lenis";

/**
 * The page's single Lenis instance (set by SmoothScroll), so components can
 * scroll programmatically through the same smoothing as the wheel.
 */
let lenis: Lenis | null = null;

export function registerLenis(instance: Lenis | null) {
  lenis = instance;
}

/** Scroll to an absolute page offset, smoothly unless motion is reduced or `instant`. */
export function scrollToY(y: number, instant = false) {
  if (lenis) {
    lenis.scrollTo(y, { immediate: instant, force: true });
    return;
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: y, behavior: reduce || instant ? "auto" : "smooth" });
}

/**
 * Freeze page scrolling (mobile menu open). Stops Lenis, and the
 * html[data-menu-open] rule in globals.css stops native scrolling.
 */
export function setScrollLocked(locked: boolean) {
  if (locked) lenis?.stop();
  else lenis?.start();
}

/**
 * Scroll so `hash`'s element sits just under the fixed header, moved by its
 * own scroll-margin-top, as a native anchor jump would.
 */
export function scrollToHash(hash: string, instant = false) {
  let target: HTMLElement | null = null;
  try {
    target = document.querySelector<HTMLElement>(hash);
  } catch {
    return; // not a valid selector, e.g. an encoded fragment
  }
  if (!target) return;
  const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) * 16 || 72;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  scrollToY(target.getBoundingClientRect().top + window.scrollY - header - margin, instant);
  history.replaceState(null, "", hash);
}
