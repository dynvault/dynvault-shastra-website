/**
 * Cleaned copies for the Gateway section (its drawing and its farms scene),
 * made from the site's own web copies (never from the originals in
 * ../shastra, which are only read by prepare-assets.mjs):
 *
 *   gateway/gateway-tower-clean.webp  the tower render with the separate
 *       black box, its post and the cable to the plinth erased (they are not
 *       part of the gateway). Same size as gateway-tower.webp, so the plinth
 *       foot and head stay where FarmsScene expects them.
 *   images/grove-{1..4}.webp, images/tower-ground.webp  the farms and the
 *       ground the tower stands on, rendered from the site's own tree
 *       (scripts/tree/render_groves.py), trimmed.
 *
 * Run after prepare-assets.mjs and scripts/tree/render_groves.py, then put
 * the printed sizes in src/content/media.ts:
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
  await save(img, "gateway/gateway-tower-clean.webp");
}

/** The groves and the tower's ground: trimmed, at twice their size on a large screen. */
async function farms() {
  const renders = [1, 2, 3, 4].map((n) => ({ name: `grove-${n}`, width: 960 }));
  for (const { name, width } of [...renders, { name: "tower-ground", width: 560 }]) {
    const trimmed = await sharp(path.join(root, "assets-src/tree/renders", `${name}.png`)).trim({ threshold: 6 }).toBuffer();
    const info = await sharp(trimmed)
      .resize({ width })
      .webp({ quality: 82, alphaQuality: 90, effort: 6 })
      .toFile(path.join(assets, "images", `${name}.webp`));
    console.log(`images/${name}.webp  ${info.width}×${info.height}`);
  }
}

await towerScene();
await farms();
