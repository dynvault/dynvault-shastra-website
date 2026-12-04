"use client";

import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";

/**
 * Decoded the way three.js uploads an <img> texture: flipped vertically (the
 * texture's flipY, which WebGL ignores for ImageBitmaps, is applied here
 * instead), no alpha premultiplication and no colour-profile conversion (the
 * files carry no profile; three uploads with conversion off).
 */
const BITMAP_OPTIONS = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" } as const;

const configureLoader = (loader: THREE.ImageBitmapLoader) => {
  loader.setOptions(BITMAP_OPTIONS);
};

/**
 * Loads image textures as ImageBitmaps, which the browser decodes off the
 * main thread. An <img> texture is decoded during its GPU upload instead,
 * on the main thread: measured at 4× CPU throttling, uploading the 2048 px
 * bark colour map took 259 ms as an <img> and 62 ms as an ImageBitmap.
 * The textures look the same (verified against screenshots).
 *
 * Suspends until every bitmap is decoded. `configure` runs once per set.
 */
export function useBitmapTextures(urls: string[], configure?: (textures: THREE.Texture[]) => void): THREE.Texture[] {
  const bitmaps = useLoader(THREE.ImageBitmapLoader, urls, configureLoader) as ImageBitmap[];
  return useMemo(() => {
    const textures = bitmaps.map((bitmap) => {
      const texture = new THREE.Texture(bitmap);
      texture.flipY = false;
      texture.needsUpdate = true;
      return texture;
    });
    configure?.(textures);
    return textures;
    // `configure` is a stable module-level function at every call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bitmaps]);
}

/** Starts loading bitmaps without suspending (e.g. alongside another loader). */
useBitmapTextures.preload = (urls: string[]) => useLoader.preload(THREE.ImageBitmapLoader, urls, configureLoader);

/** Forgets cached bitmaps (including failed loads) before a retry. */
useBitmapTextures.clear = (urls: string[]) => useLoader.clear(THREE.ImageBitmapLoader, urls);
