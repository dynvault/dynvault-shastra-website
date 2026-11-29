"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { registerLenis } from "@/lib/scroll";

/**
 * Lenis smooth scrolling driven by GSAP's ticker, so ScrollTrigger and Lenis
 * share one animation frame and never drift apart.
 *
 * - lerp 0.14: responsive, with a short settle rather than long inertia.
 * - Touch keeps native scrolling (syncTouch off), so mobile feels like mobile.
 * - Lenis honours prefers-reduced-motion itself (1:1 scrolling, instant
 *   anchor jumps). Anchor links land under the fixed header through the
 *   page's CSS scroll-padding-top, which Lenis reads; adding an offset here
 *   as well would apply the header height twice.
 */
export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.14,
      wheelMultiplier: 1,
      syncTouch: false,
      anchors: true,
      respectReducedMotion: true,
    });
    registerLenis(lenis);

    // Mobile browsers resize the viewport as their toolbars show and hide;
    // re-measuring every trigger on that causes visible jumps.
    ScrollTrigger.config({ ignoreMobileResize: true });

    const unsubscribe = lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      unsubscribe();
      gsap.ticker.remove(tick);
      registerLenis(null);
      lenis.destroy();
    };
  }, []);

  return null;
}
