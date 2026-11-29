import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev server only trusts `localhost` by default. Opening the site at
  // http://127.0.0.1:3000 had its dev connection (/_next/hmr) blocked, so the
  // page's JavaScript never started: no 3D model, Lenis or scroll animations.
  // Development only; production builds are unaffected.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Required allowlist since Next.js 16; 75 is the default quality.
    qualities: [75],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
