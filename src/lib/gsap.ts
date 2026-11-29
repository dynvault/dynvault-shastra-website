/**
 * Single place where GSAP plugins are registered. Import gsap, ScrollTrigger
 * and useGSAP from here (client components only) so registration always runs.
 */
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

/** Media query used with gsap.matchMedia() to gate all non-essential motion. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, useGSAP };
