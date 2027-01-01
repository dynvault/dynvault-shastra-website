/**
 * Renders the narrow-screen stills of the Solution section from its own 3D
 * scene, so phones see the very tree (model, bark, light) that wide screens
 * explore in 3D, without downloading it:
 *
 *   public/assets/images/tree-broad.webp         the whole tree, transparent
 *                                                  (How it works shows it too)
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
import { wideFrame } from "../src/components/three/install.framing.ts";
import { SCROLL_LENGTH } from "../src/components/three/install.story.ts";

const base = process.argv[2] ?? "http://localhost:3000";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = (name) => path.join(root, "public/assets/images", name);

/** Portrait framing (the scene's own, below 1:1), wide enough for the 3D experience. */
const VIEWPORT = { width: 1200, height: 1875 };
const SCALE = 1.25;

/** Installation progress for each close-up (the opening has finished: overview 0). */
const SHOTS = [
  { name: "tree-broad.webp", overview: 1, progress: 0, width: 1200 },
  { name: "solution-entering.webp", overview: 0, progress: 0.45, width: 800, crop: true },
  // Installed, the camera has settled lower and closer: the frame is centred on the cap.
  { name: "solution-installed.webp", overview: 0, progress: 1, width: 800, crop: true, focus: [0.473, 0.694], cropWidth: 0.5 },
];

/**
 * Where the installation point (the scene's origin) is in the whole-tree
 * shot, as fractions of the canvas: InstallCanvas's camera (FOV, VIEW) again.
 */
function capInShot(aspect) {
  const tan = Math.tan((13 * Math.PI) / 180);
  const { x, y, span } = wideFrame(aspect, true, 0);
  const length = Math.hypot(-0.12, 0.17, 1);
  const back = [-0.12 / length, 0.17 / length, 1 / length];
  const distance = span / 2 / tan;
  const flat = Math.hypot(back[0], back[2]);
  const right = [back[2] / flat, 0, -back[0] / flat];
  const up = [back[1] * right[2], back[2] * right[0] - back[0] * right[2], -back[1] * right[0]];
  const from = [-x - back[0] * distance, -y - back[1] * distance, -back[2] * distance];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const depth = -dot(from, back);
  return { x: 0.5 + dot(from, right) / depth / tan / aspect / 2, y: 0.5 - dot(from, up) / depth / tan / 2 };
}

const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=gl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: SCALE });
await page.goto(base, { waitUntil: "load" });
await page.waitForTimeout(2000);
await page.evaluate(() => document.querySelector("#solution").scrollIntoView());
await page.waitForFunction(() => document.querySelector('[data-install-stage] [data-state="model"]'), null, { timeout: 90000 });

// The pin starts at the stage's top; the timeline runs the opening, then the installation (SCROLL_LENGTH).
// Measured from the pin's spacer, which keeps the stage's place in the flow while it is pinned.
const top = await page.evaluate(() => {
  const stage = document.querySelector("[data-install-stage]");
  return (stage.closest(".pin-spacer") ?? stage).getBoundingClientRect().top + window.scrollY;
});
for (const shot of SHOTS) {
  const y = shot.overview === 1 ? top - 40 : top + VIEWPORT.height * (SCROLL_LENGTH.opening + SCROLL_LENGTH.installation * shot.progress);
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
    const whole = await image.metadata();
    const { data, info } = await sharp(png).trim().toBuffer({ resolveWithObject: true });
    const cap = capInShot(whole.width / whole.height);
    const at = (fraction, size, offset, trimmed) => ((fraction * size + offset) / trimmed).toFixed(3);
    console.log(
      `the tracker in ${shot.name} (src/content/media.ts, TREE_CAP): ` +
        `x ${at(cap.x, whole.width, info.trimOffsetLeft, info.width)}, y ${at(cap.y, whole.height, info.trimOffsetTop, info.height)}`,
    );
    image = sharp(data);
  }
  const file = out(shot.name);
  const info = await image.resize({ width: shot.width, height: shot.crop ? (shot.width * 5) / 4 : undefined }).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(file);
  console.log(`${path.relative(root, file)}: ${info.width} × ${info.height}`);
}
await browser.close();
