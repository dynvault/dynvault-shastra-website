"use client";

import { useSyncExternalStore } from "react";

/**
 * Which experience this screen gets.
 *
 * - Immersive (wide screens with WebGL): the interactive 3D scenes and their
 *   pinned scroll stories.
 * - Static (phones, portrait tablets, no WebGL, and the server render): the
 *   editorial layout with still product and tree images. No three.js code, no
 *   model downloads and no WebGL context.
 *
 * The same width also switches the layouts in CSS (`@media (min-width:
 * 960px)`), so the page is composed for its screen from the first paint and
 * does not shift when JavaScript starts. JavaScript only decides whether the
 * heavy 3D work runs.
 */
export const IMMERSIVE_MEDIA = "(min-width: 960px)";

let webgl: boolean | undefined;

/**
 * True when the browser can create a WebGL context. Probed once per page, and
 * the probe's context is released at once (browsers cap live contexts).
 */
export function supportsWebGL(): boolean {
  if (webgl !== undefined) return webgl;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    webgl = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}

/** True when this screen gets the 3D experience (never on the server). */
export function isImmersive(): boolean {
  return window.matchMedia(IMMERSIVE_MEDIA).matches && supportsWebGL();
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia(IMMERSIVE_MEDIA);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const onServer = () => false;

/**
 * Live: a window widened past the breakpoint mounts the 3D scenes; narrowed
 * below it, they unmount (and release their WebGL contexts).
 */
export function useImmersive(): boolean {
  return useSyncExternalStore(subscribe, isImmersive, onServer);
}
