/**
 * Renders the narrow-screen stills of the Solution section from its own 3D
 * scene, so phones see the very tree (model, bark, light) that wide screens
 * explore in 3D, without downloading it:
 *
 *   public/assets/images/solution-tree.webp        the whole tree, transparent
 *   public/assets/images/solution-entering.webp    the tracker entering the trunk
 *   public/assets/images/solution-installed.webp   installed: only the cap shows
 *
 * Re-run after any change to the tree model or the installation, and give
 * the files new names if their framing changes (image caches keep old ones).
 * Then update the sizes in src/content/media.ts.
 *
 * Usage, with the site running (npm run build && npm start):
 *   node scripts/solution-stills.mjs [http://localhost:3000]
 */
import { chromium } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3000";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = (name) => path.join(root, "public/assets/images", name);

/** Portrait framing (the scene's own, below 1:1), wide enough for the 3D experience. */
const VIEWPORT = { width: 960, height: 1500 };
const SCALE = 1.25;

/** Installation progress for each close-up (the opening has finished: overview 0). */
const SHOTS = [
  { name: "solution-tree.webp", overview: 1, progress: 0, width: 1200 },
  { name: "solution-entering.webp", overview: 0, progress: 0.45, width: 800, crop: true },
  // Installed, the camera has settled lower and closer: the frame is centred on the cap.
  { name: "solution-installed.webp", overview: 0, progress: 1, width: 800, crop: true, focus: [0.473, 0.694], cropWidth: 0.5 },
];

const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=gl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: SCALE });
await page.goto(base, { waitUntil: "load" });
await page.waitForTimeout(2000);
await page.evaluate(() => document.querySelector("#solution").scrollIntoView());
await page.waitForFunction(() => document.querySelector('[data-install-stage] [data-state="model"]'), null, { timeout: 90000 });

// The pin starts at the stage's top; the timeline runs 300% of the viewport:
// the opening over the first 100%, the installation over the next 200%.
// Measured from the pin's spacer, which keeps the stage's place in the flow while it is pinned.
const top = await page.evaluate(() => {
  const stage = document.querySelector("[data-install-stage]");
  return (stage.closest(".pin-spacer") ?? stage).getBoundingClientRect().top + window.scrollY;
});
for (const shot of SHOTS) {
  const y = shot.overview === 1 ? top - 40 : top + VIEWPORT.height * (1 + 2 * shot.progress);
  await page.evaluate((target) => window.scrollTo(0, target), y);
  await page.waitForFunction(
    ({ overview, progress }) => {
      const stage = document.querySelector("[data-install-stage]");
      return Math.abs(Number(stage.dataset.overview) - overview) < 0.01 && Math.abs(Number(stage.dataset.progress) - progress) < 0.01;
    },
    shot,
    { timeout: 30000 },
  );
  await page.waitForTimeout(1500);
  // The scene alone: no page, copy or fade over it.
  const style = await page.addStyleTag({
    content: `
      html, body { background: transparent !important; }
      body * { visibility: hidden !important; }
      [data-install-stage] canvas { visibility: visible !important; }
      [data-install-stage] * { mask-image: none !important; }
    `,
  });
  await page.waitForTimeout(500);
  const png = await page.locator("[data-install-stage] canvas").screenshot({ omitBackground: true });
  await style.evaluate((node) => node.remove());

  let image = sharp(png);
  if (shot.crop) {
    // A 4:5 frame round the installation point (the scene's centre line).
    const { width, height } = await image.metadata();
    const [fx, fy] = shot.focus ?? [0.5, 0.5];
    const w = Math.round(width * (shot.cropWidth ?? 0.62));
    const h = Math.min(Math.round((w * 5) / 4), height);
    const left = Math.min(width - w, Math.max(0, Math.round(width * fx - w / 2)));
    const top = Math.min(height - h, Math.max(0, Math.round(height * fy - h / 2)));
    image = sharp(png).extract({ left, top, width: w, height: h });

  } else {
    image = sharp(await sharp(png).trim().toBuffer());
  }
  const file = out(shot.name);
  const info = await image.resize({ width: shot.width }).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(file);
  console.log(`${path.relative(root, file)}: ${info.width} × ${info.height}`);
}
await browser.close();
