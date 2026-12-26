/**
 * Renders the still of the How it works 3D tree (its placeholder while the
 * scene loads, and its stand-in without WebGL) from the scene itself, so
 * the two match exactly:
 *
 *   public/assets/images/network-tree-whole.webp   516 × 862, transparent
 *
 * Give the still a new file name whenever its framing changes: image caches
 * (the browser's, Next's optimiser) would otherwise keep serving the old one
 * under the old name, and it would flash before the 3D tree.
 *
 * Usage, with the site running (npm run dev or npm start):
 *   node scripts/network-tree-poster.mjs [http://localhost:3000]
 */
import { chromium } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const WIDTH = 516;
const HEIGHT = 862;
const base = process.argv[2] ?? "http://localhost:3000";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "public/assets/images/network-tree-whole.webp");

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=gl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
await page.goto(base, { waitUntil: "load" });
// After the page has set up its scroll story (the Solution section's pin
// moves everything below it down).
await page.waitForTimeout(2000);
await page.evaluate(() => document.querySelector("#how-it-works").scrollIntoView());
await page.waitForTimeout(500);
await page.evaluate(() => document.querySelector("#how-it-works").scrollIntoView());
const tree = page.locator("#how-it-works [data-node]").first();
await tree.waitFor();
await page.waitForFunction(() => document.querySelector("#how-it-works [data-node][data-ready]"), null, { timeout: 60000 });
// The still at its own size, on nothing: no page behind it, no links over it,
// no placeholder under it.
await page.addStyleTag({
  content: `
    html, body { background: transparent !important; }
    body * { visibility: hidden !important; }
    #how-it-works [data-node][data-ready], #how-it-works [data-node][data-ready] canvas, #how-it-works [data-node][data-ready] img:not([data-nimg]) { visibility: visible !important; }
    #how-it-works [data-node][data-ready] > div { visibility: visible !important; }
  `,
});
await tree.evaluate((node, size) => {
  Object.assign(node.style, {
    position: "fixed",
    top: "0",
    left: "0",
    zIndex: "2147483647",
    width: `${size.width}px`,
    height: `${size.height}px`,
    maxWidth: "none",
  });
}, { width: WIDTH, height: HEIGHT });
await page.waitForTimeout(1500);
const png = await tree.screenshot({ omitBackground: true });
await browser.close();

await sharp(png).resize(WIDTH, HEIGHT).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(target);
console.log(`${path.relative(root, target)}: ${WIDTH}×${HEIGHT}`);
