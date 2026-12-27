/**
 * Scene-only copies for the Gateway section's farms scene ("One gateway.
 * Multiple farms."), made from the site's own web copies (never from the
 * originals in ../shastra, which are only read by prepare-assets.mjs):
 *
 *   gateway/gateway-tower-scene.webp  the tower render with the separate
 *       black box, its post and the cable to the plinth erased (they are not
 *       part of the gateway). Same size as gateway-tower.webp, so the plinth
 *       foot and head stay where FarmsScene expects them.
 *   images/farm-tree.webp  the tree with its wide soil disc trimmed to a
 *       small patch around the roots, so groves read cleaner.
 *
 * Run after prepare-assets.mjs and solution-stills.mjs:
 *   node scripts/farms-scene-assets.mjs
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const assets = path.join(root, "public/assets");

async function load(file) {
  const { data, info } = await sharp(path.join(assets, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, ...info };
}

async function save({ data, width, height }, file) {
  await sharp(data, { raw: { width, height, channels: 4 } })
    .webp({ quality: 86, alphaQuality: 90, effort: 6 })
    .toFile(path.join(assets, file));
  console.log(`${file}  ${width}×${height}`);
}

/**
 * The tower (411 × 2400). Measured from its alpha: the plinth's collar
 * spans x 57–196 down to y ≈ 1895, and its body x 73–180 from there to the
 * foot (y 2200). The box, its post and the cable lie right of that.
 */
async function towerScene() {
  const img = await load("gateway/gateway-tower.webp");
  if (img.width !== 411 || img.height !== 2400) throw new Error(`tower: unexpected size ${img.width}×${img.height}`);
  for (let y = 1870; y < img.height; y += 1) {
    // Below the collar, everything right of the plinth body goes.
    const from = y >= 1898 ? 182 : 197;
    for (let x = from; x < img.width; x += 1) img.data[(y * img.width + x) * 4 + 3] = 0;
  }
  await save(img, "gateway/gateway-tower-scene.webp");
}

/**
 * The tree (1200 × 1524): the trunk meets the soil near (580, 1440) and the
 * roots reach about 130px either side, while the soil disc spreads from
 * x 247 to 899. Below the canopy, keep an ellipse around the roots and
 * fade the rest of the disc out.
 */
async function farmTree() {
  const img = await load("images/solution-tree.webp");
  if (img.width !== 1200 || img.height !== 1524) throw new Error(`tree: unexpected size ${img.width}×${img.height}`);
  const cx = 580;
  const cy = 1446;
  const inner = { rx: 118, ry: 34 };
  const outer = { rx: 178, ry: 56 };
  const smooth = (t) => t * t * (3 - 2 * t);
  const at = (x, y) => (y * img.width + x) * 4;
  /** Solid dark bark (about rgb 30 20 10); the soil beside it is lighter (78 63 52). */
  const isBark = (x, y) => {
    const i = at(x, y);
    return img.data[i + 3] >= 230 && img.data[i] + img.data[i + 1] + img.data[i + 2] < 120;
  };
  for (let y = 1300; y < img.height; y += 1) {
    // This row's trunk: from its outermost bark pixel on the left to the
    // one on the right (lighter streaks between them included).
    let left = -1;
    let right = -1;
    if (y < cy) {
      for (let x = cx - 70; x <= cx + 70; x += 1) {
        if (isBark(x, y)) {
          if (left < 0) left = x;
          right = x;
        }
      }
    }
    for (let x = 0; x < img.width; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const di = Math.hypot(dx / inner.rx, dy / inner.ry);
      const dout = Math.hypot(dx / outer.rx, dy / outer.ry);
      // 1 inside the inner ellipse, 0 outside the outer, smooth between.
      let keep;
      if (di <= 1) keep = 1;
      else if (dout >= 1) keep = 0;
      else {
        const t = (di - 1) / (di - dout || 1);
        keep = 1 - smooth(t);
      }
      const i = at(x, y) + 3;
      // Above the soil the trunk stays whole.
      if (left >= 0 && x >= left && x <= right) keep = 1;
      img.data[i] = Math.round(img.data[i] * keep);
    }
  }
  await save(img, "images/farm-tree.webp");
}

await towerScene();
await farmTree();
