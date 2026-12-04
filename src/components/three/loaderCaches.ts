"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { BARK_TEXTURES } from "./install.config";
import { BARK_TEXTURE_URL, TRACKER_MODEL_URL } from "./tracker.config";
import { BARK_MAPS } from "./tree/SandalwoodTree";
import { useBitmapTextures } from "./useBitmapTextures";

/**
 * Forgets cached loads (including failed ones) of every 3D asset, so a
 * ModelBoundary retry fetches them again instead of rethrowing the cached
 * error.
 */
export function clearSceneCaches() {
  useGLTF.clear(TRACKER_MODEL_URL);
  useBitmapTextures.clear([BARK_TEXTURE_URL]);
  useBitmapTextures.clear(BARK_MAPS);
  useTexture.clear(BARK_TEXTURES.arm);
}
