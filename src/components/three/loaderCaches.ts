"use client";

import { useGLTF } from "@react-three/drei";
import { TREE_MODEL_URL } from "./install.config";
import { BARK_TEXTURE_URL, TRACKER_MODEL_URL } from "./tracker.config";
import { useBitmapTextures } from "./useBitmapTextures";

/**
 * Forgets cached loads (including failed ones) of every 3D asset, so a
 * ModelBoundary retry fetches them again instead of rethrowing the cached
 * error.
 */
export function clearSceneCaches() {
  useGLTF.clear(TRACKER_MODEL_URL);
  useGLTF.clear(TREE_MODEL_URL);
  useBitmapTextures.clear([BARK_TEXTURE_URL]);
}
