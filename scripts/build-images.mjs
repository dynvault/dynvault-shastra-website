/**
 * Makes every picture the page shows, in every size it needs, ahead of time:
 * Cloudflare Pages serves plain files and cannot resize an image on request.
 *
 * Reads the image paths named in src/content, writes AVIF files to
 * public/media and their list to src/lib/images.json (src/lib/image-loader.ts
 * picks from it). The originals in public/assets are only read. File names
 * change with the picture, so browsers may keep them for a year.
 *
 * Usage: npm run images   (after adding or replacing a picture)
 */
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
/** Keep in step with images.imageSizes and images.deviceSizes in next.config.ts. */
const WIDTHS = [128, 256, 384, 640, 828, 1200, 1600, 2400];

const content = path.join(root, "src/content");
const sources = new Set();
for (const file of await readdir(content)) {
  const text = await readFile(path.join(content, file), "utf8");
  for (const [, src] of text.matchAll(/"(\/assets\/[^"]+\.(?:webp|png|jpe?g|avif))"/g)) sources.add(src);
}

await rm(path.join(root, "public/media"), { recursive: true, force: true });
const manifest = {};
for (const src of [...sources].sort()) {
  const input = await readFile(path.join(root, "public", src));
  const { width: natural } = await sharp(input).metadata();
  const widths = [...WIDTHS.filter((width) => width < natural), natural].slice(0, WIDTHS.length);
  const hash = createHash("sha256").update(input).digest("hex").slice(0, 8);
  const base = path.join(root, "public", src.replace("/assets/", "/media/").replace(/\.\w+$/, ""));
  await mkdir(path.dirname(base), { recursive: true });
  let bytes = 0;
  for (const width of widths) {
    const { size } = await sharp(input).resize({ width }).avif({ quality: 64, effort: 6 }).toFile(`${base}.${hash}.${width}.avif`);
    bytes += size;
  }
  manifest[src] = { hash, widths };
  console.log(`${src}  ${widths.join(", ")}  ${Math.round(bytes / 1024)} KB`);
}
await writeFile(path.join(root, "src/lib/images.json"), `${JSON.stringify(manifest, null, 2)}\n`);
