import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev server only trusts `localhost` by default. Opening the site at
  // http://127.0.0.1:3000 had its dev connection (/_next/hmr) blocked, so the
  // page's JavaScript never started: no 3D model, Lenis or scroll animations.
  // Development only; production builds are unaffected.
  allowedDevOrigins: ["127.0.0.1"],
  // Cloudflare Pages serves plain files: the build writes the finished site to `out`.
  // Response headers live in public/_headers, because there is no server to add them.
  output: "export",
  images: {
    // Sizes are made ahead of time by scripts/build-images.mjs.
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: [640, 828, 1200, 1600, 2400],
    imageSizes: [128, 256, 384],
  },
};

export default nextConfig;
