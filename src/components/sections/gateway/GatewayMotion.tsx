"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/**
 * Scroll motion for the gateway chapter, scoped to it. The measure is
 * drawn up from the ground as the elevation comes into view: the line
 * grows, the 5 ft ticks appear in turn, and the height arrives with the
 * marker at the gateway. Scrubbed, so it reverses; under reduced motion
 * the drawing is simply complete.
 */
export function GatewayMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const drawing = q("[data-measure-line]")[0]?.closest("figure");
        if (!drawing) return;
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: drawing, start: "top 85%", end: "top 25%", scrub: 0.5 },
          })
          .fromTo(q("[data-measure-line]"), { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0)
          .fromTo(q("[data-measure-tick]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1, stagger: 0.13 }, 0)
          .fromTo(q("[data-measure-mark]"), { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.15 }, 0.9)
          .fromTo(q("[data-measure-caption]"), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.85);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
