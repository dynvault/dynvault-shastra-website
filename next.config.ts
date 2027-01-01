import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { NextConfig } from "next";

/**
 * Part of the 3D files' addresses (?v=…): it changes whenever one of them
 * does, so a browser never shows an old model it kept beside a new page.
 */
const models = createHash("sha256");
for (const file of ["sandalwood-tree.glb", "tracker.glb", "bark-cap.webp"]) {
  models.update(readFileSync(`public/assets/models/${file}`));
}

const nextConfig: NextConfig = {
  output: "export",
  allowedDevOrigins: ["127.0.0.1"],
  images: { unoptimized: true },
  env: { MODELS_VERSION: models.digest("hex").slice(0, 8) },
};

export default nextConfig;
