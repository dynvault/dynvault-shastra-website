import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests for the SHASTRA website.
 *
 *   npm run test:e2e                 build + start on :3100, run every viewport
 *   PLAYWRIGHT_BASE_URL=http://localhost:3000 npm run test:e2e   (an already running server)
 *
 * Runs the installed Google Chrome (no browser download). WebGL uses
 * SwiftShader so the 3D scenes render headless. Screenshots for visual
 * review are written to test-results/screens/<project>/.
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3100";

const desktop = (name: string, width: number, height: number) => ({
  name,
  use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width, height } },
});
const touch = (name: string, width: number, height: number) => ({
  name,
  use: {
    channel: "chrome",
    viewport: { width, height },
    // 1×: the 3D scenes render in software (SwiftShader) here; device
    // pixel ratio does not change layout, only the cost of every frame.
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    userAgent: devices["Pixel 7"].userAgent,
  },
});

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/artifacts",
  timeout: 420_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL,
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  projects: [
    desktop("desktop-1920", 1920, 1080),
    desktop("desktop-1440", 1440, 900),
    desktop("laptop-1280", 1280, 800),
    desktop("laptop-1024", 1024, 768),
    touch("tablet-768", 768, 1024),
    touch("mobile-430", 430, 932),
    touch("mobile-390", 390, 844),
    touch("mobile-360", 360, 800),
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run build && npx wrangler@4 pages dev out --port 3100",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 300_000,
      },
});
