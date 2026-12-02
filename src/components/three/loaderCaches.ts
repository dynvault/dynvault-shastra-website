"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { BARK_TEXTURES } from "./install.config";
import { BARK_TEXTURE_URL, TRACKER_MODEL_URL } from "./tracker.config";

/**
 * Forgets cached loads (including failed ones) of every 3D asset, so a
 * ModelBoundary retry fetches them again instead of rethrowing the cached
 * error.
 */
export function clearSceneCaches() {
  useGLTF.clear(TRACKER_MODEL_URL);
  for (const url of [BARK_TEXTURE_URL, ...Object.values(BARK_TEXTURES)]) useTexture.clear(url);
}
