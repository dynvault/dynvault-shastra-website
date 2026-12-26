/**
 * Builds web-ready copies of the selected SHASTRA brand assets.
 *
 * Originals in ../shastra are only ever READ. Renders are 16-bit 4K PNGs
 * (~10–25 MB each); this script trims their transparent margins, resizes
 * them and writes WebP copies into public/assets. Logos are copied as-is.
 *
 * Usage: npm run assets            (everything)
 *        npm run assets -- <text>  (only renders whose destination contains <text>)
 */
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const source = path.resolve(root, "../shastra");
const out = path.join(root, "public/assets");

/** [source file, destination (relative to public/assets), max long edge] */
const renders = [
  ["T1_Tracker_Hero_4K.png", "tracker/tracker-hero.webp", 2000],
  ["T3_Tracker_Side_Elevation_4K.png", "tracker/tracker-side.webp", 1600],
  ["T4_Tracker_Cap_Top_4K.png", "tracker/tracker-cap-top.webp", 1200],
  ["T6_Tracker_Exploded_4K.png", "tracker/tracker-exploded.webp", 2400],
  ["T7_Tracker_Cutaway_Inside_4K.png", "tracker/tracker-cutaway.webp", 1600],
  ["T8_Tracker_Cap_Antenna_Macro_4K.png", "tracker/tracker-cap-macro.webp", 1600],
  ["G3_Tower_Elevation_4K.png", "gateway/gateway-tower.webp", 2400],
  ["G8_Gateway_Box_Close_4K.png", "gateway/gateway-box.webp", 1800],
  ["G5_Solar_Antenna_Head_4K.png", "gateway/gateway-head.webp", 1600],
  ["G2_Tower_Top_View_4K.png", "gateway/gateway-head-angle.webp", 2400],
];

/**
 * Fixed crops of the official renders, transparency kept.
 * [source file, destination, crop { left, top, width, height }, output width, output height]
 */
const crops = [
  // The gateway drawing's detail view (shown in a white disc).
  ["G5_Solar_Antenna_Head_4K.png", "gateway/gateway-head-detail.webp", { left: 1098, top: 0, width: 1728, height: 2160 }, 1200, 1500],
];

/** Official SVG logos, copied byte-for-byte. */
const logos = [
  ["SHASTRA_Horizontal_Dark_Green.svg", "logos/shastra-horizontal-emerald.svg"],
  ["SHASTRA_Horizontal_White.svg", "logos/shastra-horizontal-white.svg"],
  ["SHASTRA_Horizontal_Orange_Arrow.svg", "logos/shastra-horizontal-tangerine-arrow.svg"],
  ["SHASTRA_Mark_Dark_Green.svg", "logos/shastra-mark-emerald.svg"],
];

async function prepareRender([file, dest, maxEdge]) {
  const target = path.join(out, dest);
  await mkdir(path.dirname(target), { recursive: true });

  // Trim the transparent canvas around the product, then keep a small margin.
  const trimmed = await sharp(path.join(source, file))
    .trim({ threshold: 1 })
    .toBuffer({ resolveWithObject: true });
  const pad = Math.round(Math.max(trimmed.info.width, trimmed.info.height) * 0.02);

  // sharp always resizes before extending within one pipeline, so pad first.
  const padded = await sharp(trimmed.data)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const { width, height } = await sharp(padded)
    .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86, alphaQuality: 90, effort: 6 })
    .toFile(target);

  console.log(`${dest}  ${width}×${height}`);
}

/**
 * Bark texture for the 3D cap. The GLB's cap material has no texture, so we
 * take the inner square of the official top-down cap render (T4), which
 * shows the real bark-tone finish, and use it as a tileable surface map.
 */
async function prepareBarkTexture() {
  const target = path.join(out, "models/bark-cap.webp");
  await mkdir(path.dirname(target), { recursive: true });
  const trimmed = await sharp(path.join(source, "T4_Tracker_Cap_Top_4K.png"))
    .trim({ threshold: 1 })
    .toBuffer({ resolveWithObject: true });
  // A square inscribed in the circular cap stays fully inside the bark.
  const side = Math.floor(Math.min(trimmed.info.width, trimmed.info.height) * 0.68);
  const left = Math.floor((trimmed.info.width - side) / 2);
  const top = Math.floor((trimmed.info.height - side) / 2);
  await sharp(trimmed.data)
    .extract({ left, top, width: side, height: side })
    .removeAlpha()
    .resize(1024, 1024)
    .webp({ quality: 82 })
    .toFile(target);
  console.log("models/bark-cap.webp  1024×1024");
}

async function prepareCrop([file, dest, crop, width, height]) {
  const target = path.join(out, dest);
  await mkdir(path.dirname(target), { recursive: true });
  await sharp(path.join(source, file))
    .extract(crop)
    .resize(width, height)
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toFile(target);
  console.log(`${dest}  ${width}×${height}`);
}

async function main() {
  const only = process.argv[2];
  if (only) {
    for (const render of renders.filter(([, dest]) => dest.includes(only))) await prepareRender(render);
    for (const crop of crops.filter(([, dest]) => dest.includes(only))) await prepareCrop(crop);
    return;
  }

  for (const render of renders) await prepareRender(render);
  for (const crop of crops) await prepareCrop(crop);
  await prepareBarkTexture();

  for (const [file, dest] of logos) {
    const target = path.join(out, dest);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(source, "logo", file), target);
    console.log(dest);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
