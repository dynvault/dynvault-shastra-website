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
  ["SHASTRA_Mark_Orange.svg", "logos/shastra-mark-tangerine.svg"],
  ["SHASTRA_Mark_Mint.svg", "logos/shastra-mark-mint.svg"],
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

/**
 * The exploded tracker stood upright for narrow screens: the web copy of the
 * T6 render, trimmed to its parts, with the empty space between the parts
 * shortened (each part keeps its own position across the render), then
 * turned a quarter anticlockwise so the cap is at the top and the tip at the
 * bottom.
 */
const UPRIGHT_GAP_SCALE = 0.4;

async function prepareUpright() {
  const source = path.join(out, "tracker/tracker-exploded.webp");
  const target = path.join(out, "tracker/tracker-exploded-upright.webp");
  const trimmed = sharp(await sharp(source).trim({ threshold: 1 }).toBuffer());
  const { data, info } = await trimmed.clone().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  // Columns holding any visible pixel; parts are runs of them.
  const filled = (x) => {
    for (let y = 0; y < height; y++) if (data[(y * width + x) * channels + 3] > 30) return true;
    return false;
  };
  const runs = [];
  for (let x = 0, start = -1; x <= width; x++) {
    const on = x < width && filled(x);
    if (on && start < 0) start = x;
    if (!on && start >= 0) {
      runs.push([start, x]);
      start = -1;
    }
  }

  // Lay the runs out again with shorter gaps.
  const pieces = [];
  let left = 0;
  runs.forEach(([start, end], i) => {
    if (i > 0) left += Math.round((start - runs[i - 1][1]) * UPRIGHT_GAP_SCALE);
    pieces.push({ start, end, left });
    left += end - start;
  });
  const parts = await Promise.all(
    pieces.map(async ({ start, end, left: at }) => ({
      input: await trimmed.clone().extract({ left: start, top: 0, width: end - start, height }).toBuffer(),
      left: at,
      top: 0,
    })),
  );
  const packed = await sharp({ create: { width: left, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(parts)
    .png()
    .toBuffer();

  const result = await sharp(packed)
    .rotate(-90)
    .resize({ width: 640 })
    .webp({ quality: 86, alphaQuality: 90, effort: 6 })
    .toFile(target);
  console.log(`tracker/tracker-exploded-upright.webp  ${result.width}×${result.height}`);
}

async function main() {
  const only = process.argv[2];
  if (only) {
    for (const render of renders.filter(([, dest]) => dest.includes(only))) await prepareRender(render);
    for (const crop of crops.filter(([, dest]) => dest.includes(only))) await prepareCrop(crop);
    if ("tracker/tracker-exploded-upright.webp".includes(only)) await prepareUpright();
    return;
  }

  for (const render of renders) await prepareRender(render);
  for (const crop of crops) await prepareCrop(crop);
  await prepareUpright();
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
